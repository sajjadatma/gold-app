import json
import uuid

import numpy as np
import pytest
from PIL import Image, ImageDraw
from sqlmodel import Session

from app.core.db import engine
from app.modules.brands.schemas import BrandKit
from app.modules.generations import fidelity, photo, service, smart
from app.modules.products.models import ProductImage
from tests.api.test_generations import _product
from tests.api.test_standalone_generations import _brand, _standalone_image

INVENTORY = json.dumps(
    {
        "shape": "straight rectangular chain",
        "pose": "vertical, clasp open at bottom",
        "metal": "polished gold",
        "stones": "none",
        "markings": "unknown",
        "links": "two rectangular links",
        "link_count": 2,
        "link_order": [
            {"index": 1, "appearance": "gold rectangle", "pattern": "plain"},
            {"index": 2, "appearance": "amber rectangle", "pattern": "brown spots"},
        ],
        "clasp": "lobster",
    }
)


def review_json(checks):
    return json.dumps({"checks": checks})


@pytest.fixture
def mock_inventory(monkeypatch):
    from app.core.config import settings
    from app.providers import kie

    monkeypatch.setattr(settings, "KIE_PRODUCT_REVIEW", True)
    monkeypatch.setattr(
        kie,
        "vision",
        lambda _prompt, images, _schema: (
            INVENTORY if len(images) == 1 else review_json([])
        ),
    )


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
        assert "Do not rotate the piece" in prompt
        assert ("Mandatory brand palette" in prompt) == branded
        for color in colors.values():
            assert (color in prompt) == branded
        assert smart.SOURCE_PRIORITY in prompt
        assert sources[0] == calls[0][0]
        assert ("Never copy its jewelry" in prompt) == (len(sources) == 2)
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
    assert len(calls) == 1 and len(calls[0]) == 1
    batch = first["id"]
    final = post({"action": "final", "batch_id": batch, "cell": 7}, 1)
    duplicate = post({"action": "final", "batch_id": batch, "cell": 7}, 1)
    assert duplicate["id"] == final["id"]
    assert len(calls) == 2 and calls[1][0] == calls[0][0]
    assert photo.decode(calls[1][1]).getchannel("R").getextrema() == (175, 175)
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
    assert list(map(len, calls)) == [1, 2, 1, 2]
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


@pytest.mark.parametrize("review_failure", ["none", "manual", "continue"])
def test_kie_smart_recovery(
    client, normal_user_token_headers, monkeypatch, review_failure
):
    from app.core.config import settings
    from app.providers import kie

    h = normal_user_token_headers
    b = _brand(client, h)
    source = _standalone_image(client, h, b)
    path = f"/api/v1/brands/{b}/generations"

    async def enqueue(_):
        pass

    monkeypatch.setattr("app.modules.generations.api.enqueue_generation", enqueue)
    monkeypatch.setattr(settings, "IMAGE_PROVIDER", "kie")
    monkeypatch.setattr(settings, "KIE_PREVIEW_MODEL", "gpt-image-2-5-flare")
    monkeypatch.setattr(settings, "KIE_FINAL_MODEL", "gpt-image-2-5-sunburst")
    monkeypatch.setattr(settings, "TASKS_EAGER", False)
    monkeypatch.setattr(settings, "KIE_API_KEY", "test-only")
    monkeypatch.setattr(kie, "balance", lambda: {"available": True, "balance": 100})

    monkeypatch.setattr(settings, "KIE_PRODUCT_REVIEW", True)
    calls = []

    def inspect(_prompt, images, _schema):
        calls.append(len(images))
        if len(images) == 1:
            return INVENTORY
        assert "$ref" not in str(_schema)
        if review_failure != "none" and len(calls) == 2:
            raise kie.KieError("unavailable")
        return review_json(
            [
                {
                    "index": i,
                    "score": 99,
                    "uncertain": False,
                    "changed": ["links"] if i == 1 else [],
                }
                for i in range(1, 10 if len(images) == 4 else 2)
            ]
        )

    monkeypatch.setattr(kie, "vision", inspect)
    monkeypatch.setattr(
        fidelity, "compare", lambda *_: pytest.fail("Smart Studio must use Terra only")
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
    assert submitted[0][0] == "gpt-image-2-5-flare-image-to-image"
    assert submitted[0][3:] == ("1:1", "2K")
    assert calls == [1, 4]
    if review_failure == "continue":
        assert create({"action": "final", "batch_id": batch, "cell": 4}, 6)
        assert calls == [1, 4]
        return
    if review_failure == "manual":
        for _ in range(2):
            response = client.post(f"{path}/{batch}/review?action=recheck", headers=h)
            assert response.status_code == 200, response.text
        assert calls == [1, 4, 4] and len(submitted) == 1
        with Session(engine) as session:
            assert service.credit_usage(session, uuid.UUID(b)) == (10, 0)
    for action, cost in [("final", 6), ("similar", 10)]:
        blocked = client.post(
            path,
            headers=h,
            json={
                "smart": {"action": action, "batch_id": batch, "cell": 0},
                "client_request_id": str(uuid.uuid4()),
                "quoted_units": cost,
            },
        )
        assert blocked.status_code == 422 and "mismatch" in blocked.text
    final = create({"action": "final", "batch_id": batch, "cell": 4}, 6)
    assert run(final) == "processing"
    with pytest.raises(service.GenerationError):
        run(final)
    retry(final, 6)
    assert run(final) == "processing"
    assert run(final) == run(final) == "completed"
    assert calls == ([1, 4, 4, 2] if review_failure == "manual" else [1, 4, 2])
    for submission in submitted:
        assert "Physical inventory" in submission[1]
        assert "amber rectangle" in submission[1]
        assert submission[1].endswith(smart.SOURCE_PRIORITY)

    def findings(job):
        return client.get(path + "/" + job, headers=h).json()["assets"][0][
            "integrity_findings_json"
        ]["fidelity"]

    assert findings(batch)["cells"][0]["status"] == "suspect"
    assert findings(batch)["expert_model"] == "gpt-6-1-terra"
    assert findings(batch)["cells"][1]["expert"]["decision"] == "accept"
    assert findings(final)["expert_model"] == "gpt-6-1-terra"
    assert findings(final)["expert"]["decision"] == "reject"
    assert len(submitted) == 3
    assert submitted[-1][0] == "gpt-image-2-5-sunburst-image-to-image"
    assert len(submitted[-1][2]) == 2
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


@pytest.mark.usefixtures("mock_inventory")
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


@pytest.mark.usefixtures("mock_inventory")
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
    assert len(calls[0][1]) == 5
    checks = first["assets"][0]["integrity_findings_json"]["fidelity"]["cells"]
    assert [c["view"] for c in checks] == [0, 1, 2, 3, 4, 0, 1, 2, 3]
    assert all(c["status"] == "inconclusive" for c in checks)
    for i, shot in enumerate(calls[0][0].split("from top left: ")[1].split("; ")):
        assert f"angle of original {1 + i % 5}" in shot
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
        assert images[:5] == calls[0][1]
        assert "References 1 through 5" in prompt
        assert len(images) == (5 if action == "more" else 6)
        if action != "more":
            assert "Reference 6 is a generated scene guide" in prompt
            assert "reference 2" not in prompt.lower()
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
    assert calls[-1][0].endswith(service.PRODUCT_LOCK_PROMPT)
    assert calls[-1][1][:5] == calls[0][1] and len(calls[-1][1]) == 6
    post({**start, "additional_image_ids": []})
    assert len(calls[-1][1]) == 1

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
        {"action": "start", "style": "model", "category": "ring"},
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
    assert "نور را تغییر بده" in prompt and smart.SOURCE_PRIORITY in prompt
    assert refs == [*calls[0][1], adjusted_bytes]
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


def test_smart_cutout_protects_all_nine_and_edited_versions(
    client, normal_user_token_headers, monkeypatch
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
    encoded = photo.png(ring)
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
    model = submit(
        {"action": "start", "style": "model", "category": "ring"},
        2,
        source_image_id=source,
    )
    assert model["parameters_json"]["strategy"] == "creative"
    assert calls[-1][1] == [encoded] and "9 of 9" in calls[-1][0]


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

    def check(_, tile):
        seen.append(tile.getpixel((0, 0))[0])
        return {"status": "suspect" if len(seen) == 6 else "inconclusive"}

    monkeypatch.setattr(fidelity, "compare_cell", check)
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


def test_passport_isolation_and_unavailable(monkeypatch):

    from app.modules.generations import passport
    from app.providers import kie

    calls = []

    def inspect(_prompt, images, _schema):
        calls.append(len(images))
        return INVENTORY

    monkeypatch.setattr(kie, "vision", inspect)
    brand = uuid.uuid4()
    raw = fixture(512)
    data = passport.prepare(brand, [raw])
    assert data and data == passport.prepare(brand, [raw])
    assert passport.prepare(uuid.uuid4(), [raw])
    assert passport.prepare(brand, [raw, fixture(256)])
    assert calls == [1, 1, 2]
    report = {"status": "passed", "cells": [{"status": "preserved"} for _ in range(9)]}
    monkeypatch.setattr(
        kie,
        "vision",
        lambda *_: (
            '{"checks":[{"index":1,"score":100,"uncertain":false,"changed":[]}]}'
        ),
    )
    passport.verify(report, data, [raw], photo.decode(raw))
    assert not report["expert_available"] and report["status"] == "needs_review"
    assert all("expert" not in row for row in report["cells"])
    assert not passport.prepare(uuid.uuid4(), [raw])


@pytest.mark.parametrize(
    "score,uncertain,changed,expected",
    [
        (98, False, [], "accept"),
        (97, False, [], "review"),
        (95, False, [], "review"),
        (94, False, [], "reject"),
        (100, True, [], "review"),
        (100, False, ["stones"], "reject"),
    ],
)
def test_expert_thresholds(score, uncertain, changed, expected):
    from app.modules.generations.passport import Check

    assert (
        Check(index=1, score=score, uncertain=uncertain, changed=changed).decision()
        == expected
    )


def test_kie_visual_review_transport(monkeypatch):
    import httpx

    from app.core.config import settings
    from app.modules.generations.passport import INVENTORY_SCHEMA
    from app.providers import kie

    monkeypatch.setattr(settings, "KIE_API_KEY", "test-only")
    monkeypatch.setattr(kie, "upload", lambda _: "https://example.org/fixture")
    message = {
        "type": "message",
        "status": "completed",
        "content": [{"type": "output_text", "text": "[]"}],
    }
    responses = iter(
        [
            {"status": "completed", "output": [{"type": "reasoning"}, message]},
            {"status": "incomplete", "output": [message]},
            {
                "status": "completed",
                "output": [{"type": "message", "content": [{"type": "refusal"}]}],
            },
            {"code": 500},
        ]
    )

    def request(method, url, **kwargs):
        assert method == "POST" and url.endswith("/codex/v1/responses")
        body = kwargs["json"]
        assert body["model"] == "gpt-6-1-terra" and body["stream"] is False
        fmt = body["text"]["format"]
        assert fmt["strict"] and fmt["type"] == "json_schema"
        assert (
            fmt["schema"] == INVENTORY_SCHEMA
            and "link_count" in fmt["schema"]["required"]
        )
        content = body["input"][0]["content"]
        assert content[0]["type"] == "input_text"
        assert content[-1] == {
            "type": "input_image",
            "image_url": "https://example.org/fixture",
        }
        return httpx.Response(200, json=next(responses))

    monkeypatch.setattr(httpx, "request", request)
    assert kie.vision("compare", [b"test"], INVENTORY_SCHEMA) == "[]"
    for _ in range(3):
        with pytest.raises(kie.KieError):
            kie.vision("compare", [b"test"], INVENTORY_SCHEMA)


def test_expert_cannot_override_local_veto(monkeypatch):

    from app.modules.generations import passport
    from app.providers import kie

    monkeypatch.setattr(
        kie,
        "vision",
        lambda *_: review_json(
            [
                {"index": i, "score": 100, "changed": [], "uncertain": False}
                for i in range(1, 10)
            ]
        ),
    )
    raw = fixture(512)
    report = {
        "status": "needs_review",
        "cells": [{"status": "suspect"} for _ in range(9)],
    }
    passport.verify(report, None, [raw], photo.decode(raw))
    assert report["expert_available"] and all(
        row["status"] == "suspect" for row in report["cells"]
    )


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


@pytest.mark.parametrize("count", [1, 9])
def test_scale_mismatch_overrides_high_score(monkeypatch, count):

    from app.modules.generations import passport
    from app.providers import kie

    def inspect(prompt, images, _schema):
        assert (
            "gallery plinth" in prompt
            and "18 mm" in prompt
            and len(images) == (4 if count == 9 else 2)
        )
        return review_json(
            [
                {
                    "index": i,
                    "score": 100,
                    "uncertain": False,
                    "changed": ["scale"] if i == 1 else [],
                }
                for i in range(1, count + 1)
            ]
        )

    monkeypatch.setattr(kie, "vision", inspect)
    raw = fixture(512)
    report = {"status": "passed"}
    if count == 9:
        report["cells"] = [{"status": "preserved"} for _ in range(count)]
    passport.verify(
        report, None, [raw], photo.decode(raw), category="ring", size="18 mm"
    )
    assert report["status"] == "needs_review"
    if count == 9:
        assert report["cells"][0]["status"] == "suspect"
        assert all(c["status"] == "preserved" for c in report["cells"][1:])
    else:
        assert report["expert"]["decision"] == "reject"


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
        assert sources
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


@pytest.mark.parametrize(
    "failure",
    ["unavailable", "invalid", "inconsistent", "unknown", "uncountable", "disabled"],
)
def test_passport_failure_stops_before_generation(
    client, normal_user_token_headers, monkeypatch, failure, caplog
):
    from app.core.config import settings
    from app.modules.generations.models import GenerationRequest
    from app.providers import kie

    h = normal_user_token_headers
    b = _brand(client, h)
    source = _standalone_image(client, h, b)

    async def queued(_):
        pass

    calls = []

    def inspect(_prompt, images, _schema):
        calls.append(len(images))
        if failure == "unavailable":
            raise kie.KieError("unavailable")
        if failure == "invalid":
            return "{}"
        record = json.loads(INVENTORY)
        if failure == "inconsistent":
            record["link_count"] = 5
        elif failure == "uncountable":
            record.update(link_count=None, link_order=[])
        else:
            record["pose"] = "unknown"
        return json.dumps(record)

    monkeypatch.setattr("app.modules.generations.api.enqueue_generation", queued)
    monkeypatch.setattr(settings, "IMAGE_PROVIDER", "kie")
    monkeypatch.setattr(settings, "TASKS_EAGER", False)
    monkeypatch.setattr(settings, "KIE_PRODUCT_REVIEW", failure != "disabled")
    monkeypatch.setattr(settings, "KIE_API_KEY", "test-only")
    monkeypatch.setattr(kie, "vision", inspect)
    monkeypatch.setattr(kie, "balance", lambda: {"available": True, "balance": 100})
    monkeypatch.setattr(
        kie, "submit", lambda *a, **kw: pytest.fail("Generation must not be submitted")
    )
    path = f"/api/v1/brands/{b}/generations"
    payload = {
        "source_image_id": source,
        "client_request_id": str(uuid.uuid4()),
        "quoted_units": 10,
        "smart": {"action": "start", "style": "velvet"},
    }
    response = client.post(path, json=payload, headers=h)
    rid = uuid.UUID(response.json()["id"])
    expected = (
        "Product details not visible"
        if failure in ("unknown", "uncountable")
        else "Product passport unavailable"
    )
    with Session(engine) as session:
        with pytest.raises(service.GenerationError, match=expected):
            service.run_generation(session, rid)
        assert service.run_generation(session, rid).status == "failed"
        assert (
            not session.get(GenerationRequest, rid).parameters_json["_job"].get("sent")
        )
        assert service.credit_usage(session, uuid.UUID(b)) == (0, 0)
    assert calls == ([] if failure == "disabled" else [1])
    assert client.get(f"{path}/{rid}", headers=h).json()["error_message"] == expected
    if failure == "inconsistent":
        assert "link_count/links/link_order code=link_mismatch" in caplog.text
    if failure == "unknown":
        assert "field=pose code=unobservable" in caplog.text
    assert "amber rectangle" not in caplog.text


def test_terra_inventory_format_only():
    from app.modules.generations.passport import Passport

    data = json.loads(INVENTORY)
    data.update(
        shape="engraved " * 32,
        link_count="۲",
        link_order=[
            dict(data["link_order"][0], appearance="gold rectangle " * 5),
            data["link_order"][1],
        ],
        markings=None,
        extra_note="ignored",
    )
    record = Passport.model_validate(data)
    assert record.link_count == 2 and record.markings == "unknown"
    assert (
        record.shape == data["shape"].strip()
        and len(record.link_order[0].appearance) > 60
    )
    assert "extra_note" not in record.model_dump()
    del data["markings"]
    assert Passport.model_validate(data).markings == "unknown"
    assert Passport.model_validate(dict(data, link_count=2.0)).link_count == 2


@pytest.mark.parametrize(
    "changes",
    [
        {"link_count": True},
        {"link_count": 2.1},
        {"link_count": "2 or 3"},
        {"link_count": "3"},
        {"shape": "unknown"},
        {"metal": " "},
        {"pose": "unclear"},
        {"link_order": ["gold", "unknown"]},
        {"links": "none"},
        {"link_count": None},
    ],
)
def test_terra_never_invents_details(changes):
    from app.modules.generations.passport import Passport

    with pytest.raises(ValueError):
        Passport.model_validate(json.loads(INVENTORY) | changes)


def test_inventory_zoom_and_cache(monkeypatch):
    from app.modules.generations import passport
    from app.providers import kie

    brand = uuid.uuid4()
    raw = photo.png(Image.new("RGB", (2100, 3000), "white"))
    calls = []

    def inspect(prompt, images, schema):
        calls.append([photo.decode(im).size for im in images])
        assert (
            "overlap" in prompt
            and "pattern" in schema["properties"]["link_order"]["items"]["required"]
        )
        return INVENTORY

    monkeypatch.setattr(kie, "vision", inspect)
    assert passport.prepare(brand, [raw]) and passport.prepare(brand, [raw])
    assert len(calls) == 1 and len(calls[0]) == 3
    full, first, last = calls[0]
    assert full[1] == 2048 and first == last and first[1] > 1500 and first[0] < full[0]


@pytest.mark.parametrize(
    "bad", [{"index": 1}, {"pattern": "unknown"}, {"appearance": "unclear"}]
)
def test_no_duplicate_or_unidentified_links(bad):
    from app.modules.generations.passport import Passport

    record = json.loads(INVENTORY)
    record["link_order"][1].update(bad)
    with pytest.raises(ValueError):
        Passport.model_validate(record)
