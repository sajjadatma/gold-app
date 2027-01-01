import uuid

import numpy as np
import pytest
from PIL import Image, ImageDraw
from sqlmodel import Session

from app.core.db import engine
from app.modules.brands.schemas import BrandKit
from app.modules.generations import cutout, fidelity, photo, service, smart
from app.modules.products.models import ProductImage
from tests.api.test_generations import _product
from tests.api.test_standalone_generations import _brand, _standalone_image


def fixture(size):
    image = Image.new("RGB", (size, size))
    for i in range(9):
        y, x = divmod(i, 3)
        image.paste(
            (25 * i, 100, 20), tuple(round(n * size / 3) for n in (x, y, x + 1, y + 1))
        )
    return photo.png(image)


@pytest.mark.parametrize("size", [2048, 1024, 1254, 1001])
def test_crop(size):
    raw = fixture(size)
    for i in range(9):
        im = photo.decode(smart.crop(raw, i))
        assert im.getchannel("R").getextrema() == (25 * i, 25 * i)
        assert all(abs(n - size / 3) < 1 for n in im.size)
        assert photo.decode(smart.crop(raw, i, 2)).size == tuple(n - 4 for n in im.size)
    for i, inset in [(-1, 0), (9, 0), (0, -1), (0, size)]:
        with pytest.raises(ValueError):
            smart.crop(raw, i, inset)


def test_styles():
    for style, scenes in smart.SCENES.items():
        assert len(set(scenes.split("|"))) == 9
        text = smart.prompt(
            {
                "smart_style": style,
                "smart_action": "start",
                "category": "ring",
                "_direction": {"brand": "legacy emerald mood", "product": "gold"},
                "style_notes": "",
                "variation": 1,
            }
        )
        assert all(scene in text for scene in scenes.split("|"))
        assert "legacy emerald mood" not in text and "gold" in text
        assert f"Style {style}." in text


@pytest.mark.parametrize("standalone", [True, False])
@pytest.mark.parametrize("branded", [True, False])
def test_flow(client, normal_user_token_headers, monkeypatch, standalone, branded):
    h = normal_user_token_headers
    b = _brand(client, h)
    path = f"/api/v1/brands/{b}/generations"
    colors = {"primary": "#802030", "secondary": "#C09823", "background": "#ECE3DC"}
    if branded:
        assert (
            client.patch(
                f"/api/v1/brands/{b}", headers=h, json={"kit": colors}
            ).status_code
            == 200
        )
    source = (
        {"source_image_id": _standalone_image(client, h, b)}
        if standalone
        else {"product_id": _product(client, h, b)}
    )
    calls = []
    sheet = fixture(2048)

    def generate(prompt, sources, aspect):
        calls.append(sources)
        assert aspect == "1:1"
        assert "Backgrounds only" in prompt
        assert ("Mandatory brand palette" in prompt) == branded
        for color in colors.values():
            assert (color in prompt) == branded
        assert "No jewelry" in prompt
        assert len(sources) <= 1
        return sheet if "contact sheet" in prompt else fixture(1024)

    monkeypatch.setattr(service, "generate_image", generate)

    def post(smart_input, units=2, **kwargs):
        payload = dict(
            client_request_id=str(uuid.uuid4()),
            smart=smart_input,
            quoted_units=units,
            **kwargs,
        )
        response = client.post(path, json=payload, headers=h)
        assert response.status_code == 200, response.text
        data = response.json()
        assert data["status"] == "completed", data
        assert len(data["assets"]) == 1
        assert data["assets"][0]["product_id"] == source.get("product_id")
        assert client.post(path, json=payload, headers=h).json()["id"] == data["id"]
        return data

    first = post({"action": "start", "style": "luxury"}, **source)
    assert calls == [[]]
    batch = first["id"]
    final = post({"action": "final", "batch_id": batch, "cell": 7}, 1)
    duplicate = post({"action": "final", "batch_id": batch, "cell": 7}, 1)
    assert duplicate["id"] == final["id"]
    assert calls == [[], [smart.crop(sheet, 7)]]
    assert photo.decode(calls[1][0]).getchannel("R").getextrema() == (175, 175)
    assert not final["parameters_json"].get("review_required")
    review = path + "/" + final["id"] + "/review?action="
    saved = client.post(review + "save", headers=h).json()["parameters_json"]
    assert saved["saved"] and "reviewed_asset_id" not in saved
    assert (
        client.post(
            path + "/" + batch + "/review?action=confirm", headers=h
        ).status_code
        == 422
    )
    confirmed = client.post(review + "confirm", headers=h).json()["parameters_json"]
    assert confirmed["saved"] and not confirmed.get("review_required")
    assert confirmed["reviewed_asset_id"] == final["assets"][0]["id"]
    assert client.post(
        path + "/" + final["id"] + "/review?action=save", headers=h
    ).json()["parameters_json"]["saved"]
    post({"action": "more", "batch_id": batch})
    post({"action": "similar", "batch_id": batch, "cell": 3})
    assert list(map(len, calls)) == [0, 1, 0, 1]
    assert calls[-1] == [smart.crop(sheet, 3)]
    assert (
        client.get(
            path + "?smart_session=" + first["parameters_json"]["session_id"], headers=h
        ).json()["count"]
        == 4
    )
    other = _brand(client, h)
    assert (
        client.post(
            f"/api/v1/brands/{other}/generations",
            headers=h,
            json={
                "smart": {"action": "final", "batch_id": batch, "cell": 1},
                "quoted_units": 1,
                "client_request_id": str(uuid.uuid4()),
            },
        ).status_code
        == 404
    )
    with Session(engine) as session:
        service.run_generation(session, uuid.UUID(batch))
        assert service.credit_usage(session, uuid.UUID(b)) == (7, 0)
    assert len(calls) == 4


@pytest.mark.parametrize("view_count", [1, 2, 5])
def test_kie_smart_recovery(client, normal_user_token_headers, monkeypatch, view_count):
    from app.core.config import settings
    from app.providers import kie
    from tests.api.test_generations import _png

    h = normal_user_token_headers
    b = _brand(client, h)
    source = _standalone_image(client, h, b)
    path = f"/api/v1/brands/{b}/generations"

    extra = []
    for i in range(1, view_count):
        uploaded = client.post(
            f"/api/v1/brands/{b}/images",
            headers=h,
            files={"file": ("view.png", _png((35 + i, 100, 150)), "image/png")},
        )
        assert uploaded.status_code == 200
        extra.append(uploaded.json()["id"])

    async def enqueue(_):
        pass

    monkeypatch.setattr("app.modules.generations.api.enqueue_generation", enqueue)
    monkeypatch.setattr(settings, "IMAGE_PROVIDER", "kie")
    monkeypatch.setattr(settings, "KIE_PREVIEW_MODEL", "gpt-image-2-5-flare")
    monkeypatch.setattr(settings, "KIE_FINAL_MODEL", "gpt-image-2-5-sunburst")
    monkeypatch.setattr(settings, "TASKS_EAGER", False)
    monkeypatch.setattr(settings, "KIE_API_KEY", "test-only")
    monkeypatch.setattr(kie, "balance", lambda: {"available": True, "balance": 100})

    # Only submit/poll are stubbed. Any separate analysis request must fail.
    monkeypatch.setattr(
        kie, "call", lambda *a, **kw: pytest.fail("Unexpected provider call")
    )
    submitted = []
    monkeypatch.setattr(
        kie,
        "submit",
        lambda *args, before_submit: (
            (submitted.append(args) or str(len(submitted))) if before_submit() else None
        ),
    )
    results = iter(
        [kie.KieError("download"), fixture(2048), kie.KieError("failed"), fixture(1024)]
    )

    def poll(_):
        result = next(results)
        if isinstance(result, Exception):
            raise result
        return result

    monkeypatch.setattr(kie, "poll", poll)

    def create(plan, cost):
        payload = {
            "smart": plan,
            "client_request_id": str(uuid.uuid4()),
            "source_image_id": source,
            "quoted_units": cost,
        }
        if plan["action"] == "start":
            payload["additional_image_ids"] = extra
        response = client.post(path, headers=h, json=payload)
        assert response.status_code == 200, response.text
        return response.json()["id"]

    def run(job):
        with Session(engine) as session:
            return service.run_generation(session, uuid.UUID(job)).status

    def retry(job, expected):
        url = path + "/" + job
        assert (
            client.get(url, headers=h).json()["parameters_json"]["retry_zar"]
            == expected
        )
        assert client.post(url + "/retry", headers=h).status_code == 200

    batch = create({"action": "start", "style": "studio"}, 10)
    assert run(batch) == "processing"
    with pytest.raises(service.GenerationError):
        run(batch)
    retry(batch, 0)
    assert run(batch) == "completed"
    assert len(submitted) == 1
    assert submitted[0][0] == "gpt-image-2-5-flare-text-to-image"
    assert submitted[0][3:] == ("1:1", "2K")
    final = create({"action": "final", "batch_id": batch, "cell": 4}, 6)
    assert run(final) == "processing"
    with pytest.raises(service.GenerationError):
        run(final)
    retry(final, 6)
    assert run(final) == "processing"
    assert run(final) == run(final) == "completed"
    assert submitted[0][2] == []
    assert submitted[1][2] == submitted[-1][2] == [smart.crop(fixture(2048), 4)]
    for submission in submitted:
        assert "Physical inventory" not in submission[1]
        assert "Backgrounds only" in submission[1] and "No jewelry" in submission[1]

    def findings(job):
        return client.get(path + "/" + job, headers=h).json()["assets"][0][
            "integrity_findings_json"
        ]["fidelity"]

    assert len(findings(batch)["cells"]) == 9
    assert all("expert" not in cell for cell in findings(batch)["cells"])
    assert findings(final)["method"] == "opaque_pixels"
    assert findings(batch)["cells"] == [{"view": 0, "status": "preserved"}] * 9
    assert "expert" not in findings(final)
    assert (
        client.post(f"{path}/{batch}/review?action=recheck", headers=h).status_code
        == 422
    )
    assert len(submitted) == 3
    assert submitted[-1][0] == "gpt-image-2-5-sunburst-image-to-image"
    assert len(submitted[-1][2]) == 1
    assert submitted[-1][3:] == ("1:1", "1K")
    with Session(engine) as session:
        assert service.credit_usage(session, uuid.UUID(b)) == (16, 0)

    monkeypatch.setattr(kie, "balance", lambda: pytest.fail("Manual edit queried Kie"))
    local = create(
        {
            "action": "edit",
            "edit_from": final,
            "batch_id": batch,
            "cell": 4,
            "adjustments": {"ratio": "9:16", "warmth": 10},
        },
        0,
    )
    assert run(local) == "completed"
    assert len(submitted) == 3
    with Session(engine) as session:
        assert service.credit_usage(session, uuid.UUID(b)) == (16, 0)


@pytest.mark.parametrize("sent", [False, True])
def test_removed_cancel_and_progress(
    client, normal_user_token_headers, monkeypatch, sent
):
    from app.core.config import settings
    from app.providers import kie

    async def enqueue(_):
        pass

    h = normal_user_token_headers
    b = _brand(client, h)
    source = _standalone_image(client, h, b)
    path = f"/api/v1/brands/{b}/generations"
    monkeypatch.setattr("app.modules.generations.api.enqueue_generation", enqueue)
    monkeypatch.setattr(settings, "IMAGE_PROVIDER", "kie")
    monkeypatch.setattr(settings, "TASKS_EAGER", False)
    monkeypatch.setattr(settings, "KIE_API_KEY", "test-only")
    monkeypatch.setattr(kie, "balance", lambda: {"available": True, "balance": 100})
    submissions = []
    monkeypatch.setattr(
        kie,
        "submit",
        lambda *args, before_submit: (
            (submissions.append(True) or "abc") if before_submit() else None
        ),
    )
    monkeypatch.setattr(
        kie, "call", lambda *args, **kwargs: {"state": "generating", "progress": 63}
    )
    result = client.post(
        path,
        headers=h,
        json={
            "client_request_id": str(uuid.uuid4()),
            "source_image_id": source,
            "quoted_units": 10,
            "smart": {"action": "start", "style": "studio"},
        },
    ).json()
    rid = uuid.UUID(result["id"])
    url = f"{path}/{rid}"
    assert "progress" not in result["parameters_json"]
    assert result["parameters_json"]["stage"] == "queued"
    if sent:
        with Session(engine) as session:
            for _ in range(2):
                assert service.run_generation(session, rid).status == "processing"
        assert client.get(url, headers=h).json()["parameters_json"]["progress"] == 63
    assert (
        client.post(
            f"/api/v1/brands/{_brand(client, h)}/generations/{rid}/cancel",
            headers=h,
        ).status_code
        == 404
    )
    for _ in range(2):
        assert client.post(url + "/cancel", headers=h).status_code == 404
    assert client.get(url, headers=h).json()["status"] == (
        "processing" if sent else "queued"
    )
    monkeypatch.setattr(kie, "poll", lambda _: fixture(2048))
    with Session(engine) as session:
        if not sent:
            assert service.run_generation(session, rid).status == "processing"
        assert service.run_generation(session, rid).status == "completed"
        assert service.credit_usage(session, uuid.UUID(b)) == (10, 0)

    assert len(submissions) == 1


@pytest.mark.parametrize("phase", ["upload", "dispatch", "poll"])
def test_cancel_during_provider_io(
    client, normal_user_token_headers, monkeypatch, phase
):
    from app.core.config import settings
    from app.providers import kie

    async def queued(_):
        pass

    h = normal_user_token_headers
    brand = _brand(client, h)
    source = _standalone_image(client, h, brand)
    path = f"/api/v1/brands/{brand}/generations"
    monkeypatch.setattr("app.modules.generations.api.enqueue_generation", queued)
    monkeypatch.setattr(settings, "IMAGE_PROVIDER", "kie")
    monkeypatch.setattr(settings, "TASKS_EAGER", False)
    monkeypatch.setattr(settings, "KIE_API_KEY", "test-only")
    monkeypatch.setattr(kie, "balance", lambda: {"available": True, "balance": 100})
    result = client.post(
        path,
        headers=h,
        json={
            "client_request_id": str(uuid.uuid4()),
            "source_image_id": source,
            "quoted_units": 10,
            "smart": {"action": "start", "style": "studio"},
        },
    ).json()
    rid = uuid.UUID(result["id"])
    calls = []

    def cancel():
        response = client.post(f"{path}/{rid}/cancel", headers=h)
        assert response.status_code == 404

    def upload(_):
        if phase == "upload":
            cancel()
        return "https://example.invalid/ref.png"

    def dispatch(endpoint, **_kwargs):
        assert endpoint == "/api/v1/jobs/createTask"
        calls.append(endpoint)
        if phase == "dispatch":
            cancel()
        return {"taskId": "mock"}

    def poll(_):
        if phase == "poll":
            cancel()
        return fixture(2048)

    monkeypatch.setattr(kie, "upload", upload)
    monkeypatch.setattr(kie, "call", dispatch)
    monkeypatch.setattr(kie, "poll", poll)
    with Session(engine) as session:
        assert service.run_generation(session, rid).status == "processing"
        assert service.run_generation(session, rid).status == "completed"
        assert service.run_generation(session, rid).status == "completed"
        assert len(calls) == 1
        assert service.credit_usage(session, uuid.UUID(brand)) == (10, 0)
    assert len(client.get(f"{path}/{rid}", headers=h).json()["assets"]) == len(calls)


def test_kie_enqueue_immediately(monkeypatch):
    import asyncio
    from unittest.mock import AsyncMock

    from app.core.config import settings
    from app.workers import tasks

    pool = AsyncMock()
    monkeypatch.setattr(tasks, "create_pool", AsyncMock(return_value=pool))
    monkeypatch.setattr(settings, "IMAGE_PROVIDER", "kie")
    rid = uuid.uuid4()
    asyncio.run(tasks.enqueue_generation(rid))
    pool.enqueue_job.assert_awaited_once_with(
        "run_generation_task", str(rid), _job_id=f"studio:{rid}"
    )
    pool.aclose.assert_awaited_once()


@pytest.mark.parametrize("category", smart.PLACEMENT)
@pytest.mark.parametrize("action", ["start", "more", "similar", "final"])
def test_model_placement_per_scene(category, action):
    prompt = smart.prompt(
        {
            "smart_style": "model",
            "category": category,
            "smart_action": action,
            "_direction": {"product": category, "brand": "warm classic"},
            "style_notes": "satin and stone",
            "variation": 3,
        }
    )
    placement = smart.PLACEMENT[category]
    assert smart.IDENTITY_DETAILS[category] in prompt
    assert smart.SOURCE_PRIORITY in prompt
    assert "product-only" in prompt
    assert "Keep complete jewelry" not in prompt
    if category == "ring":
        assert "finger passes through the ring" in prompt
    if action == "final":
        assert "If the wearer is missing" in prompt
        assert placement in prompt and "contact sheet" not in prompt
    else:
        for i in range(1, 10):
            assert f"{i}. {placement}," in prompt
        assert "All 9 of 9" in prompt


@pytest.mark.parametrize("style", smart.SCENES)
@pytest.mark.parametrize("action", ["start", "more", "similar"])
def test_diverse_shoots(style, action):
    params = {
        "smart_style": style,
        "smart_action": action,
        "category": "ring",
        "_direction": {"product": "signet", "brand": "warm classic"},
        "style_notes": "",
        "variation": 0,
    }
    first = smart.prompt(params)
    assert first.count("visible angle of original 1") == 9
    assert "A straight chain must stay straight" in first
    assert "Ignore the reference background, pose" not in first
    assert "low side profile" not in first and "45 degree" not in first
    assert "All 9 cells must depict the same exact piece from reference 1" in first
    assert first.index(smart.SOURCE_PRIORITY) > first.index("Optional notes")
    final = smart.prompt({**params, "smart_action": "final"})
    assert final.endswith(smart.SOURCE_PRIORITY)
    assert "Never copy its jewelry" in final
    shots = first.split("from top left: ")[1].split("; ")
    assert len(shots) == 9
    target = "wardrobe" if style == "model" else "backdrop accents"
    colors = [f"{color} {target}" for color in smart.PALETTES[style].split("|")]
    for group in (smart.FRAMES, smart.LIGHTS, colors):
        assert len(set(group)) == 9
        assert all(sum(cue in shot for shot in shots) == 1 for cue in group)
    if style == "model":
        assert all(
            sum(pose in shot for shot in shots) == 1 for pose in smart.HAND_POSES
        )
    if action == "similar":
        assert (
            "reference 2" in first
            and "Keep reference 2 scene materials, pose" not in first
        )
    else:
        assert all(scene in first for scene in smart.SCENES[style].split("|"))
    for shift in range(1, 9):
        next_shots = (
            smart.prompt({**params, "variation": shift})
            .split("from top left: ")[1]
            .split("; ")
        )
        assert all(old != new for old, new in zip(shots, next_shots, strict=True))


@pytest.mark.parametrize("product_mode", [True, False])
def test_multiple_originals(
    client, normal_user_token_headers, monkeypatch, product_mode
):
    from tests.api.test_generations import _png

    h = normal_user_token_headers
    brand = _brand(client, h)
    root = f"/api/v1/brands/{brand}"
    product = _product(client, h, brand) if product_mode else None
    path = root + (f"/products/{product}" if product else "") + "/images"
    ids = []
    if product:
        ids.append(
            client.get(root + f"/products/{product}", headers=h).json()["images"][0][
                "id"
            ]
        )
    for i in range(len(ids), 5):
        uploaded = client.post(
            path,
            headers=h,
            files={"file": ("view.png", _png((35 + i, 100, 150)), "image/png")},
        )
        assert uploaded.status_code == 200, uploaded.text
        ids.append(
            uploaded.json()["images"][-1]["id"] if product else uploaded.json()["id"]
        )
    calls = []

    def render(prompt, sources, _aspect):
        calls.append((prompt, sources))
        return fixture(2048 if "contact sheet" in prompt else 1024)

    monkeypatch.setattr(service, "generate_image", render)

    def post(body, expected=200):
        result = client.post(
            root + "/generations",
            headers=h,
            json={**body, "client_request_id": str(uuid.uuid4())},
        )
        assert result.status_code == expected, result.text
        if expected == 200:
            assert result.json()["status"] == "completed", result.text
        return result.json()

    start = {
        "product_id": product,
        "source_image_id": ids[0],
        "smart": {"action": "start", "style": "studio"},
        "quoted_units": 2,
    }
    other = _standalone_image(client, h, _brand(client, h))
    for invalid, code in (
        ([other], 404),
        ([ids[0]], 422),
        ([ids[1], ids[1]], 422),
        (ids, 422),
    ):
        post({**start, "additional_image_ids": invalid}, code)
    if product:
        post(
            {**start, "additional_image_ids": [_standalone_image(client, h, brand)]},
            404,
        )
    assert not calls
    first = post(start if product else {**start, "additional_image_ids": ids[1:]})
    assert first["parameters_json"]["additional_image_ids"] == ids[1:]
    assert calls[0][1] == []
    checks = first["assets"][0]["integrity_findings_json"]["fidelity"]["cells"]
    assert checks == [{"view": 0, "status": "preserved"}] * 9
    shots = calls[0][0].split("From top left in row-major order: ")[1]
    for i in range(1, 10):
        assert f"{i}. " in shots
    for action in ("more", "similar", "final"):
        result = post(
            {
                "smart": {
                    "action": action,
                    "batch_id": first["id"],
                    "cell": None if action == "more" else 1,
                },
                "quoted_units": 1 if action == "final" else 2,
            }
        )
        prompt, images = calls[-1]
        assert "Backgrounds only" in prompt and "No jewelry" in prompt
        assert images == ([] if action == "more" else [smart.crop(fixture(2048), 1)])
    # The owner can edit an unconfirmed final.
    classic = {
        "mode": "edit",
        "source_asset_id": result["assets"][0]["id"],
        "edit_instruction": "warmer light",
    }
    post(classic)
    assert (
        client.post(
            root + "/generations/" + result["id"] + "/review?action=confirm", headers=h
        ).status_code
        == 200
    )
    post(classic)
    assert "No objects, jewelry" in calls[-1][0]
    assert calls[-1][1] == []
    post({**start, "additional_image_ids": []})
    assert calls[-1][1] == []

    if product:
        response = client.delete(f"{path}/{ids[1]}", headers=h)
        assert response.status_code == 200
        post({**start, "additional_image_ids": [ids[1]]}, 404)
        current = post(start)
        assert current["parameters_json"]["additional_image_ids"] == ids[2:]


def test_kie_multiple_views_in_one_task(monkeypatch):
    from app.providers import kie

    uploaded = []

    def upload(raw):
        uploaded.append(raw)
        return f"https://example.invalid/{len(uploaded)}.png"

    tasks = []

    def submit(endpoint, **kwargs):
        assert endpoint == "/api/v1/jobs/createTask"
        tasks.append(kwargs["json"]["input"]["input_urls"])
        return {"taskId": "mock"}

    monkeypatch.setattr(kie, "upload", upload)
    monkeypatch.setattr(kie, "call", submit)
    refs = [b"front", b"side", b"rear", b"detail", b"oblique", b"scene"]
    kie.submit("gpt-image-2-5-sunburst-image-to-image", "test", refs, "1:1", "1K")
    assert uploaded == refs
    assert tasks == [[f"https://example.invalid/{n}.png" for n in range(1, 7)]]


def test_edit_versions(client, normal_user_token_headers, monkeypatch):
    h = normal_user_token_headers
    brand = _brand(client, h)
    path = f"/api/v1/brands/{brand}/generations"
    original = _standalone_image(client, h, brand)
    side = client.post(
        f"/api/v1/brands/{brand}/images",
        headers=h,
        files={"file": ("view.png", fixture(256), "image/png")},
    ).json()["id"]
    calls = []

    def generate(prompt, sources, aspect):
        calls.append((prompt, sources, aspect))
        return fixture(1024)

    monkeypatch.setattr(service, "generate_image", generate)

    def submit(plan, units, status=200, **fields):
        body = dict(
            smart=plan,
            quoted_units=units,
            client_request_id=str(uuid.uuid4()),
            **fields,
        )
        response = client.post(path, headers=h, json=body)
        assert response.status_code == status, response.text
        if status == 200:
            assert response.json()["status"] == "completed", response.text
            assert (
                client.post(path, headers=h, json=body).json()["id"]
                == response.json()["id"]
            )
        return response.json()

    batch = submit(
        {"action": "start", "style": "studio", "category": "ring"},
        2,
        source_image_id=original,
        additional_image_ids=[side],
    )
    cell = {"batch_id": batch["id"], "cell": 2}
    first = submit(dict(cell, action="final"), 1)

    def download(data):
        return client.get(
            f"{path}/assets/{data['assets'][0]['id']}/download", headers=h
        ).content

    before = download(first)
    edit = dict(cell, action="edit", edit_from=first["id"])
    manual = dict(
        edit, adjustments={"ratio": "4:5", "brightness": 15, "sharpness": 30, "x": 0}
    )
    submit(dict(edit, cell=1), 1, 422, edit_instruction="test")
    submit(dict(edit, edit_from=batch["id"]), 1, 422, edit_instruction="test")
    submit(manual, 0, 422, edit_instruction="test")
    submit(edit, 0, 409, edit_instruction="test")
    submit(dict(edit, adjustments={"ratio": "1:1", "zoom": 999}), 0, 422)
    adjusted = submit(manual, 0)
    assert len(calls) == 2
    assert adjusted["parameters_json"]["credits"] == 0
    adjusted_bytes = download(adjusted)
    assert photo.decode(adjusted_bytes).size == (819, 1024)
    assert download(first) == before
    ai = submit(
        dict(edit, edit_from=adjusted["id"]), 1, edit_instruction="نور را تغییر بده"
    )
    assert ai["id"] != adjusted["id"]
    assert len(calls) == 3
    prompt, refs, ratio = calls[-1]
    assert ratio == "4:5"
    assert "نور را تغییر بده" in prompt and "Backgrounds only" in prompt
    assert calls[0][1] == [] and len(refs) == 1 and refs[0] != adjusted_bytes
    assert submit(dict(cell, action="final"), 1)["id"] == first["id"]
    with Session(engine) as session:
        assert service.credit_usage(session, uuid.UUID(brand)) == (4, 0)


def test_signature_palette():
    kit = BrandKit(primary="#802030", secondary="#C09823", background="#ECE3DC")
    direction = service.brand_direction({"kit": kit.model_dump()})
    assert all(c in direction for c in (kit.primary, kit.secondary, kit.background))
    assert "Never tint jewelry" in direction
    assert not service.brand_direction({})
    assert not service.brand_direction({"colors": [{"hex": "untrusted"}]})
    assert "#802030" in service.brand_direction({"colors": [{"hex": "#802030"}]})


@pytest.mark.parametrize("action", ["start", "more", "similar"])
def test_signature_scenes(action):
    prompt = smart.prompt(
        {
            "smart_style": "model",
            "smart_action": action,
            "category": "ring",
            "_direction": {"product": "ring", "brand": "old palette"},
            "style_notes": "",
            "variation": 2,
        },
        branded=True,
    )
    assert prompt.count("brand palette wardrobe") == 9
    assert "Optional brand" not in prompt and "old palette" not in prompt
    assert all(cue in prompt for cue in smart.FRAMES)


@pytest.mark.parametrize("action", ["start", "similar", "more", "final", "edit"])
def test_lock_outweighs_conflicting_user_text(action):
    p = {
        "smart_action": action,
        "smart_style": "model",
        "category": "ring",
        "_direction": {"brand": "rose gold", "product": "add a diamond"},
        "style_notes": "change the gold to silver",
        "edit_instruction": "remove a stone",
        "variation": 2,
        "additional_image_ids": ["side"],
    }
    prompt = smart.prompt(p)
    assert prompt.count(service.PRODUCT_LOCK_PROMPT) == 1
    assert prompt.index(service.PRODUCT_LOCK_PROMPT) > max(
        prompt.find(s)
        for s in [p["style_notes"], p["edit_instruction"], p["_direction"]["product"]]
    )
    assert "Never guess obscured details" in prompt
    if action in ("similar", "final", "edit"):
        assert "Reference 3 is a generated scene guide only" in prompt


@pytest.mark.parametrize("opaque", [False, True])
def test_smart_cutout_protects_all_nine_and_edited_versions(
    client, normal_user_token_headers, monkeypatch, opaque
):
    h = normal_user_token_headers
    brand = _brand(client, h)
    root = f"/api/v1/brands/{brand}"
    assert (
        client.patch(root, headers=h, json={"kit": {"primary": "#802030"}}).status_code
        == 200
    )
    ring = Image.new("RGBA", (256, 256))

    draw = ImageDraw.Draw(ring)
    draw.ellipse((28, 52, 215, 212), outline="#dbad51", width=11)
    draw.rectangle((110, 40, 165, 63), fill="#53768c")
    original = ring
    if opaque:
        original = Image.new("RGBA", ring.size, "white")
        original.alpha_composite(ring)
    monkeypatch.setattr(cutout, "infer", lambda _: photo.png(ring.getchannel("A")))
    encoded = photo.png(original)
    source = client.post(
        root + "/images", files={"file": ("gold.png", encoded, "image/png")}, headers=h
    ).json()["id"]
    calls = []

    def render(prompt, refs, _ratio):
        assert "#802030" in prompt
        calls.append((prompt, refs))
        return fixture(2048 if "contact sheet" in prompt else 1024)

    monkeypatch.setattr(service, "generate_image", render)

    def submit(plan, cost, **options):
        response = client.post(
            root + "/generations",
            headers=h,
            json={
                "smart": plan,
                "client_request_id": str(uuid.uuid4()),
                "quoted_units": cost,
                **options,
            },
        )
        assert response.status_code == 200, response.text
        result = response.json()
        assert result["status"] == "completed", result
        return result

    def pixels(result):
        assert result["parameters_json"]["strategy"] == "lock"
        asset = result["assets"][0]
        assert asset["integrity_findings_json"]["fidelity"]["status"] == "passed"
        return client.get(
            root + "/generations/assets/" + asset["id"] + "/download", headers=h
        ).content

    def check(raw):
        im = photo.decode(raw)
        x, y = (im.width - 256) // 2, (im.height - 256) // 2
        actual = np.asarray(im.crop((x, y, x + 256, y + 256)))
        expected = np.asarray(ring)
        opaque = expected[:, :, 3] == 255
        assert opaque.any() and np.array_equal(actual[opaque], expected[opaque])

    batch = submit({"action": "start", "style": "luxury"}, 2, source_image_id=source)
    assert calls[0][1] == [] and "Backgrounds only" in calls[0][0]
    assert (
        batch["assets"][0]["integrity_findings_json"]["fidelity"]["cells"]
        == [{"status": "preserved", "view": 0}] * 9
    )
    grid = pixels(batch)
    monkeypatch.setattr(
        cutout, "infer", lambda *_: pytest.fail("Cutout must be reused")
    )
    for i in range(9):
        check(smart.crop(grid, i))
    cell = {"batch_id": batch["id"], "cell": 4}
    final = submit(dict(cell, action="final"), 1)
    check(pixels(final))
    assert final["assets"][0]["integrity_status"] == (
        "needs_review"
        if final["assets"][0]["integrity_findings_json"]["quality"]["findings"]
        else "passed"
    )
    assert calls[-1][1] == [smart.crop(fixture(2048), 4)]
    review = root + "/generations/" + final["id"] + "/review?action=confirm"
    confirmed = client.post(review, headers=h)
    assert confirmed.status_code == 200
    assert confirmed.json()["assets"][0]["integrity_findings_json"]["manual_match"]
    assert pixels(confirmed.json()) == pixels(final)
    manual = submit(
        dict(
            cell,
            action="edit",
            edit_from=final["id"],
            adjustments={"ratio": "4:5", "warmth": 50, "contrast": 40},
        ),
        0,
    )
    assert len(calls) == 2
    check(pixels(manual))
    assert (
        not manual["parameters_json"].get("review_required")
        and "reviewed_asset_id" not in manual["parameters_json"]
    )
    ai = submit(
        dict(cell, action="edit", edit_from=manual["id"]),
        1,
        edit_instruction="ژست را تغییر بده",
    )
    check(pixels(ai))
    assert len(calls) == 3 and calls[-1][1][0] != pixels(manual)
    assert (
        not ai["parameters_json"].get("review_required")
        and "reviewed_asset_id" not in ai["parameters_json"]
    )
    more = submit({"action": "more", "batch_id": batch["id"]}, 2)
    check(smart.crop(pixels(more), 0))
    assert calls[-1][1] == []
    before = len(calls)
    model = client.post(
        root + "/generations",
        headers=h,
        json={
            "smart": {"action": "start", "style": "model", "category": "ring"},
            "quoted_units": 2,
            "client_request_id": str(uuid.uuid4()),
            "source_image_id": source,
        },
    )
    assert model.status_code == 400 and "preserve product pixels" in model.text
    assert len(calls) == before


def test_mismatched_original_stops_before_provider(
    client, normal_user_token_headers, monkeypatch
):
    h = normal_user_token_headers
    brand = _brand(client, h)
    source = _standalone_image(client, h, brand)
    with Session(engine) as db:
        image = db.get(ProductImage, uuid.UUID(source))
        assert image.content_hash
        image.content_hash = "0" * 64
        db.commit()

    def unexpected(*_args):
        pytest.fail("Provider called with the wrong product")

    monkeypatch.setattr(service, "generate_image", unexpected)
    response = client.post(
        f"/api/v1/brands/{brand}/generations",
        headers=h,
        json={
            "smart": {"action": "start", "style": "studio"},
            "client_request_id": str(uuid.uuid4()),
            "quoted_units": 2,
            "source_image_id": source,
        },
    )
    assert response.status_code == 200
    assert response.json()["status"] == "failed"
    assert response.json()["assets"] == []
    with Session(engine) as db:
        assert service.credit_usage(db, uuid.UUID(brand)) == (0, 0)


def test_unverified_grid_fails_closed(monkeypatch):
    monkeypatch.setattr(photo, "preserve", lambda _source, tile: (tile, False))
    with pytest.raises(ValueError, match="Product pixels changed"):
        photo.preserve_grid(Image.new("RGBA", (32, 32)), Image.new("RGB", (1024, 1024)))


def test_jpeg_chain_preserves_open_links_and_dark_motifs(monkeypatch):
    from io import BytesIO

    original = Image.new("RGB", (600, 1200), "#e4e2de")
    draw = ImageDraw.Draw(original)
    for i in range(11):
        top = 42 + i * 100
        draw.rounded_rectangle(
            (265, top, 335, top + 115),
            radius=15,
            outline="#5c321a" if i in (2, 4, 6, 8) else "#d7a338",
            width=12,
        )
    raw = BytesIO()
    original.save(raw, "JPEG", quality=94)
    source = photo.decode(raw.getvalue())
    matte = original.convert("L").point(lambda x: 255 if x < 210 else 0)
    monkeypatch.setattr(cutout, "infer", lambda _: photo.png(matte))
    cutout.apply(uuid.uuid4(), raw.getvalue(), source)
    alpha = source.getchannel("A")
    assert alpha.tobytes() == matte.tobytes()
    for i in range(11):
        assert alpha.getpixel((271, 92 + i * 100)) == 255
        assert alpha.getpixel((300, 92 + i * 100)) == 0
    source.putalpha(alpha)
    grid = photo.preserve_grid(source, Image.new("RGB", (2048, 2048), "white"))
    for i in range(9):
        photo.verify_cutout(source, smart.tile(grid, i), 3)


def test_auto_cutout_requires_complete_foreground(monkeypatch):
    from app.providers.ai import AIProviderError

    matte = Image.new("L", (512, 512))
    monkeypatch.setattr(cutout, "infer", lambda _: photo.png(matte))

    def apply():
        source = Image.new("RGBA", matte.size, "ivory")
        cutout.apply(uuid.uuid4(), photo.png(source), source)
        return source.getchannel("A")

    with pytest.raises(AIProviderError, match="incomplete"):
        apply()
    draw = ImageDraw.Draw(matte)
    draw.ellipse((100, 150, 370, 355), outline=255, width=18)
    alpha = apply()
    assert alpha.getpixel((113, 252)) == 255 and alpha.getpixel((235, 252)) == 0
    draw.ellipse((155, 15, 310, 130), outline=255, width=18)
    assert apply().tobytes() == matte.tobytes()
    draw.line((230, 340, 230, 512), fill=255, width=18)
    with pytest.raises(AIProviderError, match="incomplete"):
        apply()


def test_transparent_cutout_requires_complete_piece(monkeypatch):
    from app.providers.ai import AIProviderError

    monkeypatch.setattr(
        cutout, "infer", lambda _: pytest.fail("Never redraw transparent input")
    )
    source = Image.new("RGBA", (512, 512))
    brand = uuid.uuid4()
    with pytest.raises(AIProviderError, match="incomplete"):
        cutout.apply(brand, photo.png(source), source)
    draw = ImageDraw.Draw(source)
    draw.ellipse((100, 150, 370, 355), outline="#ce912a", width=18)
    before = source.tobytes()
    key = cutout.apply(brand, photo.png(source), source)
    assert source.tobytes() == before
    alpha = source.getchannel("A")
    assert alpha.getpixel((113, 252)) == 255 and alpha.getpixel((235, 252)) == 0
    draw.ellipse((155, 15, 310, 130), outline="#ce912a", width=18)
    with pytest.raises(AIProviderError, match="unavailable"):
        cutout.apply(brand, photo.png(source), source, key)
    draw.line((230, 340, 230, 512), fill="#ce912a", width=18)
    with pytest.raises(AIProviderError, match="incomplete"):
        cutout.apply(brand, photo.png(source), source)


def test_tile_checks_geometry_and_pixel_tampering():
    pattern = Image.fromarray(
        np.random.default_rng(12).integers(0, 256, (380, 380), dtype=np.uint8)
    ).convert("RGBA")
    ref = fidelity.landmarks(pattern)
    assert fidelity.compare_cell(ref, pattern)["status"] == "similar"
    assert (
        fidelity.compare_cell(ref, Image.new("RGBA", pattern.size))["status"]
        == "inconclusive"
    )
    scrambled = pattern.copy()
    boxes = [
        (x, y, x + 95, y + 95) for x in range(0, 380, 95) for y in range(0, 380, 95)
    ]
    for box, target in zip(boxes, reversed(boxes), strict=True):
        scrambled.paste(pattern.crop(box), target)
    assert fidelity.compare_cell(ref, scrambled)["status"] == "suspect"
    source = Image.new("RGBA", (50, 50))
    ImageDraw.Draw(source).rectangle((10, 10, 40, 40), fill="gold")
    grid = photo.preserve_grid(source, Image.new("RGBA", (1024, 1024)))
    grid.putpixel((512, 512), (0, 0, 0, 255))
    with pytest.raises(ValueError, match="after cropping"):
        photo.verify_cutout(source, smart.tile(grid, 4))


def test_suspect_cell_not_billable(client, normal_user_token_headers, monkeypatch):
    h = normal_user_token_headers
    brand = _brand(client, h)
    path = f"/api/v1/brands/{brand}/generations"
    seen = []

    from app.modules.generations.models import GeneratedAsset

    verify = photo.verify_cutout

    def check(original, tile, inset):
        verify(original, tile, inset)
        seen.append(tile.getpixel((0, 0))[0])

    monkeypatch.setattr(photo, "verify_cutout", check)
    monkeypatch.setattr(service, "generate_image", lambda *_: fixture(2048))
    result = client.post(
        path,
        headers=h,
        json={
            "source_image_id": _standalone_image(client, h, brand),
            "smart": {"action": "start", "style": "studio"},
            "client_request_id": str(uuid.uuid4()),
            "quoted_units": 2,
        },
    ).json()
    assert seen == [25 * i for i in range(9)]
    # Historical suspect cells must remain blocked, even with the new verifier.
    with Session(engine) as session:
        asset = session.get(GeneratedAsset, uuid.UUID(result["assets"][0]["id"]))
        findings = asset.integrity_findings_json
        cells = list(findings["fidelity"]["cells"])
        cells[5] = {"status": "suspect"}
        asset.integrity_findings_json = {
            **findings,
            "fidelity": {**findings["fidelity"], "cells": cells},
        }
        session.commit()
    for action, cost in (("similar", 2), ("final", 1)):
        response = client.post(
            path,
            headers=h,
            json={
                "smart": {"action": action, "batch_id": result["id"], "cell": 5},
                "client_request_id": str(uuid.uuid4()),
                "quoted_units": cost,
            },
        )
        assert response.status_code == 422 and "mismatch" in response.text
    with Session(engine) as session:
        assert service.credit_usage(session, uuid.UUID(brand)) == (2, 0)


@pytest.mark.parametrize("action", ["start", "more", "similar", "final", "edit"])
def test_scale_applies_to_every_smart_frame(action):
    params = {
        "category": "ring",
        "smart_action": action,
        "smart_style": "minimal",
        "variation": 0,
        "style_notes": "",
        "edit_instruction": "gallery",
        "_direction": {"brand": "warm", "product": "ring", "size": "18 mm"},
    }
    for text in (smart.prompt(params), smart.backdrop_prompt(params)):
        assert "ring opening fits ONE finger" in text and "18 mm" in text
        assert "macro framing" in text and "travertine pedestal" not in text
    assert "Empty macro surface only" in smart.backdrop_prompt(params)


@pytest.mark.parametrize(
    ("width", "height", "ratio"),
    [
        (1080, 1920, "9:16"),
        (1080, 1350, "4:5"),
        (1080, 1080, "1:1"),
        (1200, 800, "16:9"),
    ],
)
def test_studio_output_size(
    client, normal_user_token_headers, monkeypatch, width, height, ratio
):
    h = normal_user_token_headers
    b = _brand(client, h)
    path = f"/api/v1/brands/{b}/generations"
    source = _standalone_image(client, h, b)
    frames = []

    def generate(prompt, sources, aspect):
        if frames:
            assert f"Compose for {aspect}" in prompt
        assert len(sources) == int(bool(frames))
        assert "Backgrounds only" in prompt
        frames.append(aspect)
        return fixture(1024)

    monkeypatch.setattr(service, "generate_image", generate)

    def submit(plan, units, **fields):
        response = client.post(
            path,
            headers=h,
            json={
                "client_request_id": str(uuid.uuid4()),
                "smart": plan,
                **fields,
                "quoted_units": units,
                "source_image_id": source,
            },
        )
        assert response.status_code == 200, response.text
        return response.json()

    grid = submit(
        {
            "action": "start",
            "style": "velvet",
            "output_width": width,
            "output_height": height,
        },
        2,
    )
    result = submit({"action": "final", "batch_id": grid["id"], "cell": 0}, 1)
    assert frames == ["1:1", ratio]
    asset = result["assets"][0]
    assert (asset["width"], asset["height"]) == (width, height)

    edited = submit(
        {
            "action": "edit",
            "batch_id": grid["id"],
            "cell": 0,
            "edit_from": result["id"],
        },
        1,
        edit_instruction="نور گرم‌تر",
    )
    updated = edited["assets"][0]
    assert (updated["width"], updated["height"]) == (width, height)
