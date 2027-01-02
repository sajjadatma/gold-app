import io
import uuid

import httpx
import numpy as np
import pytest
from PIL import Image, ImageDraw
from sqlmodel import Session

from app.core.config import settings
from app.core.db import engine
from app.modules.generations import fidelity, photo
from app.modules.generations.service import credit_usage, run_generation
from app.modules.products.quality import analyze_product_image
from app.providers import kie
from tests.api.test_generations import _brand, _png, _product


def test_ring():
    im = Image.new("RGBA", (400, 400))
    ImageDraw.Draw(im).ellipse((40, 40, 360, 360), outline="gold", width=3)
    out, ok = photo.preserve(im, Image.new("RGB", im.size, "white"))
    assert ok and out.getpixel((200, 200))[:3] == (255, 255, 255)
    assert photo.mask(out) is None
    assert analyze_product_image(photo.png(im)).findings["visibility"] < 0.1
    assert not fidelity.compare(photo.png(im), out)["available"]
    _, flags = fidelity.correspondence(
        np.eye(2), np.array([[1, 0]]), np.arange(2), np.arange(1)
    )
    assert flags[0]["patches"] == [1]


def test_select(client, normal_user_token_headers):
    h = normal_user_token_headers
    b = _brand(client, h)
    p = _product(client, h, b)
    path = f"/api/v1/brands/{b}/generations"
    payload = {
        "product_id": p,
        "preview_count": 2,
        "quoted_units": 2,
        "client_request_id": str(uuid.uuid4()),
    }
    data = client.post(path, headers=h, json=payload).json()
    assert len(data["assets"]) == 2 and "_job" not in data["parameters_json"]
    assert client.post(path, headers=h, json=payload).json()["id"] == data["id"]
    payload = {
        "concept_id": data["assets"][1]["id"],
        "resolution": "2K",
        "quoted_units": 2,
    }
    assert (
        client.post(
            f"/api/v1/brands/{_brand(client, h)}/generations", headers=h, json=payload
        ).status_code
        == 404
    )
    result = client.post(path, headers=h, json=payload)
    assert result.status_code == 200, result.text
    assert result.json()["assets"][0]["height"] == 2048
    with Session(engine) as session:
        assert credit_usage(session, uuid.UUID(b)) == (4, 0)


def test_remote_recovery(client, normal_user_token_headers, monkeypatch):
    h = normal_user_token_headers
    b = _brand(client, h)
    p = _product(client, h, b)

    async def queued(_):
        pass

    monkeypatch.setattr("app.modules.generations.api.enqueue_generation", queued)
    monkeypatch.setattr(settings, "IMAGE_PROVIDER", "kie")
    monkeypatch.setattr(settings, "TASKS_EAGER", False)
    monkeypatch.setattr(settings, "KIE_API_KEY", "test-only")
    monkeypatch.setattr(kie, "balance", lambda: {"available": True, "balance": 100})
    calls = []
    monkeypatch.setattr(
        kie,
        "submit",
        lambda *args, before_submit: (
            (calls.append(True) or "abc") if before_submit() else None
        ),
    )
    results = iter([None, _png()])
    monkeypatch.setattr(kie, "poll", lambda task: next(results))
    path = f"/api/v1/brands/{b}/generations"
    data = client.post(
        path,
        headers=h,
        json={
            "product_id": p,
            "quoted_units": 6,
            "aspect_ratio": "1:1",
            "client_request_id": str(uuid.uuid4()),
        },
    ).json()
    for status in ("processing", "processing", "completed", "completed"):
        with Session(engine) as session:
            req = run_generation(session, uuid.UUID(data["id"]))
            assert req.status == status
            if status == "processing":
                assert req.parameters_json["_job"]["task"] == "abc"
    assert len(calls) == 1


def test_balance(
    client, normal_user_token_headers, superuser_token_headers, monkeypatch
):
    monkeypatch.setattr(kie, "_cache", {})
    monkeypatch.setattr(settings, "KIE_API_KEY", None)
    assert not kie.balance()["available"]
    monkeypatch.setattr(kie, "_cache", {})
    monkeypatch.setattr(kie, "call", lambda path: 10)
    path = "/api/v1/admin/image-balance"
    assert client.get(path, headers=normal_user_token_headers).status_code in (400, 403)
    assert client.get(path, headers=superuser_token_headers).json()["low"]
    with pytest.raises(kie.KieError):
        kie.checked("https://localhost/x")


def test_adapter(monkeypatch):
    monkeypatch.setattr(kie, "upload", lambda _: "https://tempfile.redpandaai.co/file")
    calls = []
    monkeypatch.setattr(
        kie, "call", lambda path, **kw: calls.append((path, kw)) or {"taskId": "abc"}
    )
    assert kie.submit("nano-banana-3", "scene", [_png()], "4:5", "1K") == "abc"
    assert calls[0][1]["json"]["input"]["image_input"]
    with pytest.raises(ValueError):
        photo.cells(Image.new("RGB", (1024, 1024)), 4)


def test_lock_final_reuses_scene(client, normal_user_token_headers, monkeypatch):
    h = normal_user_token_headers
    b = _brand(client, h)
    root = f"/api/v1/brands/{b}"
    im = Image.new("RGBA", (900, 900))
    ImageDraw.Draw(im).ellipse((100, 100, 800, 800), outline="gold", width=24)
    upload = client.post(
        root + "/images",
        headers=h,
        files={"file": ("ring.png", photo.png(im), "image/png")},
    )
    assert upload.status_code == 200
    path = root + "/generations"
    preview = client.post(
        path, headers=h, json={"source_image_id": upload.json()["id"]}
    ).json()
    assert preview["parameters_json"]["strategy"] == "lock"

    def unexpected(*_args):
        pytest.fail("No second provider call allowed")

    monkeypatch.setattr("app.modules.generations.service.generate_image", unexpected)
    final = client.post(
        path,
        headers=h,
        json={
            "concept_id": preview["assets"][0]["id"],
            "resolution": "2K",
            "quoted_units": 2,
        },
    ).json()
    assert (
        final["assets"][0]["integrity_findings_json"]["fidelity"]["status"] == "passed"
    )


def test_sheet_validation():
    image = Image.new("RGB", (1024, 1024), "white")
    for x in [0, 512]:
        for y in [0, 512]:
            ImageDraw.Draw(image).ellipse(
                (x + 50, y + 50, x + 450, y + 450), fill="gold"
            )
    assert len(photo.cells(image, 4)) == 4


def test_timeout_does_not_resubmit(monkeypatch):
    from app.modules.generations.models import GenerationRequest
    from app.modules.generations.remote import remote_step

    request = GenerationRequest(
        brand_id=uuid.uuid4(),
        parameters_json={"_job": {"started": 1, "task": "existing"}},
    )
    monkeypatch.setattr(kie, "submit", lambda *args: pytest.fail("duplicate"))
    with pytest.raises(kie.KieError, match="timeout"):
        remote_step(None, request, "", [])


def test_partial_reservation_retries_only_missing_image(
    client, normal_user_token_headers, monkeypatch
):
    from app.modules.generations import service

    h = normal_user_token_headers
    b = _brand(client, h)
    root = f"/api/v1/brands/{b}"
    product = _product(client, h, b)
    original = service.generate_image
    calls = []

    def partial(*args):
        calls.append(1)
        if len(calls) == 2:
            raise RuntimeError("test failure")
        return original(*args)

    monkeypatch.setattr(service, "generate_image", partial)
    data = client.post(
        root + "/generations",
        headers=h,
        json={"product_id": product, "preview_count": 2, "quoted_units": 2},
    ).json()
    assert data["status"] == "failed" and len(data["assets"]) == 1
    with Session(engine) as session:
        assert credit_usage(session, uuid.UUID(b)) == (1, 0)
    retried = client.post(
        root + "/generations/" + data["id"] + "/retry", headers=h
    ).json()
    assert len(retried["assets"]) == 2 and len(calls) == 3
    with Session(engine) as session:
        assert credit_usage(session, uuid.UUID(b)) == (2, 0)


@pytest.mark.parametrize(
    "sources,expected",
    [
        (False, "gpt-image-2-5-sunburst-text-to-image"),
        (True, "gpt-image-2-5-sunburst-image-to-image"),
    ],
)
def test_gpt_25_request_contract(monkeypatch, sources, expected):
    monkeypatch.setattr(kie, "upload", lambda _: "https://tempfile.redpandaai.co/file")
    calls = []
    monkeypatch.setattr(
        kie,
        "call",
        lambda path, **kwargs: calls.append(kwargs["json"]) or {"taskId": "task"},
    )
    model = "gpt-image-2-5-sunburst" + (
        "-image-to-image" if sources else "-text-to-image"
    )
    assert (
        kie.submit(model, "scene", [_png()] if sources else [], "4:5", "1K") == "task"
    )
    assert calls[0]["model"] == expected
    assert calls[0]["input"]["aspect_ratio"] == "3:4"
    assert ("input_urls" in calls[0]["input"]) is sources


def test_kie_credit_gate(client, normal_user_token_headers, monkeypatch):
    h = normal_user_token_headers
    b = _brand(client, h)
    product = _product(client, h, b)
    monkeypatch.setattr(settings, "IMAGE_PROVIDER", "kie")
    monkeypatch.setattr(settings, "TASKS_EAGER", False)
    monkeypatch.setattr(settings, "KIE_API_KEY", "test-only")
    monkeypatch.setattr(kie, "_cache", {})
    values = iter([0, 5, 5.04, "nan"])
    monkeypatch.setattr(kie, "call", lambda path: next(values))
    path = f"/api/v1/brands/{b}/generations"
    for ready, final_ready, status in [
        (0, 0, 402),
        (0, 0, 402),
        (0, 1, 402),
        (-1, -1, 503),
    ]:
        kie._cache["until"] = 0
        pricing = client.get(path + "/pricing", headers=h).json()
        assert pricing["kie_ready"] == ready and "balance" not in pricing
        assert pricing["smart_final_ready"] == final_ready
        assert ("balance" in kie.balance()) == (ready == 0)
        response = client.post(
            path,
            headers=h,
            json={
                "product_id": product,
                "quoted_units": 6,
                "aspect_ratio": "1:1",
                "client_request_id": str(uuid.uuid4()),
            },
        )
        assert response.status_code == status


@pytest.mark.parametrize(
    "model,rates",
    [
        ("gpt-image-2", [6, 10, 16]),
        ("gpt-image-2-5-sunburst", [6, 10, 16]),
        ("gpt-image-2-5-flare", [6, 10, 16]),
        ("nano-banana-3", [4, 6, 9]),
    ],
)
def test_zar_quotes(model, rates, monkeypatch):
    from app.modules.generations.pricing import price

    monkeypatch.setattr(settings, "KIE_PRICES", {})
    monkeypatch.setattr(settings, "STUDIO_SHEETS", True)
    for size, rate in zip(("1K", "2K", "4K"), rates, strict=True):
        quote = price(size, 3, False, "kie", model)
        assert quote["units"] == quote["estimated"] == rate * 3
    assert price("4K", 4, True, "kie", model)["units"] == rates[2]
    assert price("1K", 1, False, "kie", model + "-image-to-image")["units"] == rates[0]


def test_admin_kie_allowance(
    client, normal_user_token_headers, superuser_token_headers, monkeypatch
):
    from app.modules.generations import api
    from app.modules.generations.models import GenerationRequest

    async def queued(_):
        pass

    monkeypatch.setattr(api, "enqueue_generation", queued)
    monkeypatch.setattr(api, "STARTING_UNITS", 0)
    monkeypatch.setattr(settings, "IMAGE_PROVIDER", "kie")
    monkeypatch.setattr(settings, "TASKS_EAGER", False)
    monkeypatch.setattr(settings, "KIE_API_KEY", "test-only")
    balance = {"available": True, "balance": 6}
    monkeypatch.setattr(kie, "balance", lambda: balance)
    for h in (normal_user_token_headers, superuser_token_headers):
        brand = _brand(client, h)
        path = f"/api/v1/brands/{brand}/generations"
        payload = {
            "product_id": _product(client, h, brand),
            "quoted_units": 6,
            "client_request_id": str(uuid.uuid4()),
        }
        if h is normal_user_token_headers:
            assert client.post(path, headers=h, json=payload).status_code == 400
            continue
        with monkeypatch.context() as local:
            local.setattr(settings, "IMAGE_PROVIDER", "default")
            local_request = {**payload, "quoted_units": 1}
            assert client.post(path, headers=h, json=local_request).status_code == 400
        balance["balance"] = 5
        assert client.post(path, headers=h, json=payload).status_code == 402
        balance["available"] = False
        assert client.post(path, headers=h, json=payload).status_code == 503
        balance.update(available=True, balance=6)
        response = client.post(path, headers=h, json=payload)
        assert response.status_code == 200
        rid = response.json()["id"]
        with Session(engine) as session:
            request = session.get(GenerationRequest, uuid.UUID(rid))
            request.status = "failed"
            session.commit()
        retry = f"{path}/{rid}/retry"
        balance["balance"] = 0
        assert client.post(retry, headers=h).status_code == 402
        balance["balance"] = 6
        assert client.post(retry, headers=h).status_code == 200


def test_upload_preserves_phone_orientation_and_transparency(monkeypatch):
    sent = []

    def mock(path, **kwargs):
        assert path == "/api/file-stream-upload"
        name, data, mime = kwargs["files"]["file"]
        assert name == kwargs["data"]["fileName"]
        sent.append((name, data, mime))
        return {"downloadUrl": "https://tempfile.redpandaai.co/file"}

    monkeypatch.setattr(kie, "call", mock)
    monkeypatch.setattr(settings, "KIE_OUTPUT_HOSTS", ["tempfile.redpandaai.co"])
    im = Image.new("RGB", (320, 210), "white")
    ImageDraw.Draw(im).rectangle((0, 0, 60, 210), fill="black")
    exif = Image.Exif()
    exif[274] = 6
    exif[315] = "private photographer"
    raw = io.BytesIO()
    im.save(raw, "JPEG", exif=exif)
    kie.upload(raw.getvalue())
    name, data, mime = sent[0]
    assert name.endswith(".jpg") and mime == "image/jpeg"
    with Image.open(io.BytesIO(data)) as result:
        assert result.size == (210, 320) and result.format == "JPEG"
        assert result.getpixel((100, 10))[0] < 5 and not result.getexif()
    layer = Image.new("RGBA", (80, 80), (15, 22, 34, 128))
    kie.upload(photo.png(layer))
    name, data, mime = sent[1]
    assert name.endswith(".png") and mime == "image/png"
    assert photo.decode(data).tobytes() == layer.tobytes()


def test_upload_timeout_before_paid_submission(monkeypatch, caplog):
    calls = []

    def timeout(method, url, **kwargs):
        calls.append((method, url, kwargs["timeout"]))
        raise httpx.WriteTimeout("private payload")

    monkeypatch.setattr(settings, "KIE_API_KEY", "test-only")
    monkeypatch.setattr(httpx, "request", timeout)
    with pytest.raises(kie.KieError, match="unavailable"):
        kie.submit(
            "nano-banana-3",
            "sample",
            [photo.png(Image.new("RGB", (200, 200)))],
            "1:1",
            "2K",
            before_submit=lambda: pytest.fail("Unexpected submission"),
        )
    assert calls == [("POST", "https://kieai.redpandaai.co/api/file-stream-upload", 90)]
    assert "WriteTimeout" in caplog.text and "private payload" not in caplog.text


@pytest.mark.parametrize("count", [0, 1, 4])
def test_seedream_single_task(monkeypatch, count):
    from app.modules.generations.pricing import seedream_credits

    calls = []
    monkeypatch.setattr(
        kie, "upload", lambda raw, *, limit: f"https://example.invalid/{raw.hex()}"
    )
    monkeypatch.setattr(
        kie,
        "call",
        lambda path, **kwargs: (
            calls.append((path, kwargs["json"])) or {"taskId": "task"}
        ),
    )
    sources = [bytes([i]) for i in range(count)]
    assert kie.submit("seedream/5-5", "scene", sources, "1:1", "2K") == "task"
    params = {
        "prompt": "scene",
        "aspect_ratio": "1:1",
        "size": "2K",
        "output_format": "png",
    }
    if count:
        params["image_urls"] = [
            f"https://example.invalid/{i:02x}" for i in range(count)
        ]
    assert calls == [
        (
            "/api/v1/jobs/createTask",
            {
                "model": "seedream/5-5-"
                + ("image-to-image" if count else "text-to-image"),
                "input": params,
            },
        )
    ]
    assert kie.provider_ratio("seedream/5-5", "4:5") == "3:4"
    assert seedream_credits("2K", 1) == 7.74
    assert seedream_credits("1K", 2) == 6.48
