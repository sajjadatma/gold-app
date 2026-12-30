import json
import uuid
from concurrent.futures import ThreadPoolExecutor
from threading import Event

import httpx
import pytest
from sqlmodel import Session

from app.core.config import settings
from app.core.db import engine
from app.modules.products.assessment import inspect_photo, readiness
from app.modules.products.models import ProductImage
from app.providers import kie
from tests.api.test_standalone_generations import _brand, _png, _standalone_image

RESULT = {
    "category": "ring",
    "focus": 90,
    "lighting": 80,
    "framing": 70,
    "detail": 100,
    "advice": "نور ملایم‌تر استفاده کنید.",
    "styles": ["black", "macro"],
}


@pytest.fixture
def original(client, normal_user_token_headers, monkeypatch):
    h = normal_user_token_headers
    brand = _brand(client, h)
    image = _standalone_image(client, h, brand)
    monkeypatch.setattr(settings, "KIE_API_KEY", "test")
    monkeypatch.setattr(settings, "IMAGE_PROVIDER", "kie")
    return h, brand, image


def test_cache_and_privacy(client, original, superuser_token_headers, monkeypatch):
    h, b, i = original
    path = f"/api/v1/brands/{b}/images/{i}"
    calls = []
    monkeypatch.setattr(
        kie, "assess_jewelry", lambda x: calls.append(x) or json.dumps(RESULT)
    )
    assert (
        client.get(path + "/quality", headers=h).json()["analysis_status"]
        == "available"
    )
    assert (
        client.post(path + "/analysis", headers=superuser_token_headers).status_code
        == 404
    )
    assert not calls
    first = client.post(path + "/analysis", headers=h).json()
    assert first["score"] == 87 and first["assessment"] == RESULT
    assert client.post(path + "/analysis", headers=h).json() == first
    assert client.get(path + "/quality", headers=h).json() == first
    with Session(engine) as session:
        image = session.get(ProductImage, uuid.UUID(i))
        duplicate = ProductImage(
            brand_id=image.brand_id,
            storage_key="duplicate-" + str(uuid.uuid4()),
            content_type=image.content_type,
            content_hash=image.content_hash,
            width=image.width,
            height=image.height,
            quality_findings_json=image.quality_findings_json,
        )
        session.add(duplicate)
        session.commit()
        assert inspect_photo(session, duplicate, request_analysis=True).score == 87
    assert len(calls) == 1
    other = _brand(client, h)
    other_image = _standalone_image(client, h, other)
    assert (
        client.get(
            f"/api/v1/brands/{other}/images/{other_image}/quality", headers=h
        ).json()["assessment"]
        is None
    )


def test_concurrent(original, monkeypatch):
    _, _, i = original
    sent = Event()
    release = Event()
    calls = []

    def provider(raw):
        calls.append(raw)
        sent.set()
        assert release.wait(8)
        return json.dumps(RESULT)

    def run():
        with Session(engine) as session:
            return inspect_photo(
                session, session.get(ProductImage, uuid.UUID(i)), request_analysis=True
            )

    monkeypatch.setattr(kie, "assess_jewelry", provider)
    with ThreadPoolExecutor(max_workers=2) as pool:
        pending = pool.submit(run)
        assert sent.wait(5)
        try:
            assert run().analysis_status == "processing"
        finally:
            release.set()
        assert pending.result().score == 87
    assert len(calls) == 1


def test_invalid_or_ambiguous_result_not_rebilled(client, original, monkeypatch):
    h, b, i = original
    calls = []
    monkeypatch.setattr(
        kie,
        "assess_jewelry",
        lambda x: calls.append(x) or json.dumps({**RESULT, "focus": 250}),
    )
    for _ in range(2):
        data = client.post(f"/api/v1/brands/{b}/images/{i}/analysis", headers=h).json()
        assert data["analysis_status"] == "uncertain" and data["score"] is None
    assert len(calls) == 1


def test_kie_chat(monkeypatch):
    monkeypatch.setattr(kie, "upload", lambda raw: "https://example.com/texture")

    def post(url, **kwargs):
        assert url == "https://api.kie.ai/gemini-3-6-flash-openai/v1/chat/completions"
        body = kwargs["json"]
        assert not body["stream"]
        assert (
            body["messages"][0]["content"][1]["image_url"]["url"]
            == "https://example.com/texture"
        )
        return httpx.Response(200, json={"choices": [{"message": {"content": "OK"}}]})

    monkeypatch.setattr(httpx, "post", post)
    assert kie.assess_jewelry(_png()) == "OK"
    monkeypatch.setattr(
        httpx, "post", lambda *a, **kw: httpx.Response(200, json={"code": 401})
    )
    with pytest.raises(kie.KieError):
        kie.assess_jewelry(_png())


def test_readiness():
    assert readiness(1000, []) == 100
    assert readiness(120, []) < 50
    assert readiness(400, ["likely_blurred", "overexposed"]) < 70


def test_upload_failure_allows_manual_retry(client, original, monkeypatch):
    h, b, i = original
    path = f"/api/v1/brands/{b}/images/{i}/analysis"

    def fail(_raw):
        raise kie.KieError("not uploaded")

    monkeypatch.setattr(kie, "upload", fail)
    assert client.post(path, headers=h).status_code == 503
    monkeypatch.setattr(kie, "assess_jewelry", lambda raw: json.dumps(RESULT))
    assert client.post(path, headers=h).json()["score"] == 87
