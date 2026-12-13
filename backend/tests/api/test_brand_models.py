import io

from fastapi.testclient import TestClient
from PIL import Image
from sqlmodel import Session

from app.core.config import settings
from tests.utils.user import authentication_token_from_email
from tests.utils.utils import random_email


def _png(color: tuple[int, int, int] = (150, 120, 90)) -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", (48, 64), color).save(buffer, format="PNG")
    return buffer.getvalue()


def _brand(client: TestClient, headers: dict[str, str], name: str = "Model Brand") -> str:
    response = client.post(
        f"{settings.API_V1_STR}/brands", headers=headers, json={"name": name}
    )
    assert response.status_code == 200
    return response.json()["id"]


def _create_model(client: TestClient, headers: dict[str, str], brand_id: str, type_: str, name: str = "Aria") -> dict:
    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/models",
        headers=headers,
        json={"type": type_, "name": name, "config_json": {"age_range": "25-35"}},
    )
    assert response.status_code == 200, response.text
    return response.json()


def test_virtual_model_reaches_ready_and_default(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    model = _create_model(client, normal_user_token_headers, brand_id, "virtual")
    assert model["status"] == "draft"

    previews = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/models/{model['id']}/generate-previews",
        headers=normal_user_token_headers,
    )
    assert previews.status_code == 200, previews.text
    detail = previews.json()
    assert detail["status"] == "ready"
    assert len(detail["references"]) == 3
    assert sum(1 for ref in detail["references"] if ref["is_canonical"]) == 1

    default = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/models/{model['id']}/default",
        headers=normal_user_token_headers,
    )
    assert default.status_code == 200
    assert default.json()["is_default"] is True


def test_real_model_requires_consent(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    model = _create_model(client, normal_user_token_headers, brand_id, "real", "Noor")

    upload = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/models/{model['id']}/references",
        headers=normal_user_token_headers,
        files=[("file", ("noor.png", _png(), "image/png"))],
    )
    assert upload.status_code == 200, upload.text
    assert upload.json()["status"] == "draft"
    assert len(upload.json()["references"]) == 1

    blocked = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/models/{model['id']}/default",
        headers=normal_user_token_headers,
    )
    assert blocked.status_code == 400

    consent = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/models/{model['id']}/consent",
        headers=normal_user_token_headers,
        json={
            "confirmation_text_version": "2026-01",
            "permission_scope": "brand_imagery",
        },
    )
    assert consent.status_code == 200, consent.text
    assert consent.json()["status"] == "ready"
    assert consent.json()["consent"]["permission_scope"] == "brand_imagery"

    default = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/models/{model['id']}/default",
        headers=normal_user_token_headers,
    )
    assert default.status_code == 200
    assert default.json()["is_default"] is True


def test_real_model_consent_requires_reference(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    model = _create_model(client, normal_user_token_headers, brand_id, "real")
    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/models/{model['id']}/consent",
        headers=normal_user_token_headers,
        json={"confirmation_text_version": "1", "permission_scope": "brand"},
    )
    assert response.status_code == 400


def test_virtual_model_cannot_record_consent(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    model = _create_model(client, normal_user_token_headers, brand_id, "virtual")
    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/models/{model['id']}/consent",
        headers=normal_user_token_headers,
        json={"confirmation_text_version": "1", "permission_scope": "brand"},
    )
    assert response.status_code == 400


def test_real_model_previews_are_rejected(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    model = _create_model(client, normal_user_token_headers, brand_id, "real")
    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/models/{model['id']}/generate-previews",
        headers=normal_user_token_headers,
    )
    assert response.status_code == 400


def test_reference_must_be_an_image(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    model = _create_model(client, normal_user_token_headers, brand_id, "real")
    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/models/{model['id']}/references",
        headers=normal_user_token_headers,
        files=[("file", ("book.pdf", b"%PDF-1.4 fake", "application/pdf"))],
    )
    assert response.status_code == 400


def test_only_one_default_model(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    first = _create_model(client, normal_user_token_headers, brand_id, "virtual", "One")
    second = _create_model(client, normal_user_token_headers, brand_id, "virtual", "Two")
    for model in (first, second):
        client.post(
            f"{settings.API_V1_STR}/brands/{brand_id}/models/{model['id']}/generate-previews",
            headers=normal_user_token_headers,
        )
        client.post(
            f"{settings.API_V1_STR}/brands/{brand_id}/models/{model['id']}/default",
            headers=normal_user_token_headers,
        )
    models = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/models",
        headers=normal_user_token_headers,
    ).json()["data"]
    assert sum(1 for model in models if model["is_default"]) == 1


def test_models_are_tenant_isolated(
    client: TestClient, db: Session, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    model = _create_model(client, normal_user_token_headers, brand_id, "virtual")
    other_headers = authentication_token_from_email(
        client=client, email=random_email(), db=db
    )
    assert (
        client.get(
            f"{settings.API_V1_STR}/brands/{brand_id}/models/{model['id']}",
            headers=other_headers,
        ).status_code
        == 404
    )


def test_content_manager_can_manage_models(
    client: TestClient, db: Session, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    manager_email = random_email()
    manager_headers = authentication_token_from_email(
        client=client, email=manager_email, db=db
    )
    client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/members",
        headers=normal_user_token_headers,
        json={"email": manager_email, "role": "content_manager"},
    )
    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/models",
        headers=manager_headers,
        json={"type": "virtual", "name": "Manager Model"},
    )
    assert response.status_code == 200


def test_model_update_canonical_download_and_archive(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    headers = normal_user_token_headers
    brand_id = _brand(client, headers)
    model = _create_model(client, headers, brand_id, "real")
    url = f"{settings.API_V1_STR}/brands/{brand_id}/models/{model['id']}"
    updated = client.patch(url, headers=headers, json={"name": "  Noor  ", "config_json": {"wardrobe": "linen"}})
    assert updated.status_code == 200
    assert updated.json()["name"] == "Noor"
    assert updated.json()["config_json"] == {"wardrobe": "linen"}
    assert client.patch(url, headers=headers, json={"name": " "}).status_code == 422
    images = [_png(), _png((30, 50, 70))]
    for n, data in enumerate(images):
        uploaded = client.post(url + "/references", headers=headers, files={"file": (f"model-{n}.png", data, "image/png")})
        assert uploaded.status_code == 200
    rid = uploaded.json()["references"][1]["id"]
    canonical = client.post(url + "/canonical", headers=headers, json={"reference_id": rid})
    assert canonical.status_code == 200
    assert [ref["id"] for ref in canonical.json()["references"] if ref["is_canonical"]] == [rid]
    missing = "00000000-0000-0000-0000-000000000001"
    assert client.post(url + "/canonical", headers=headers, json={"reference_id": missing}).status_code == 404
    assert client.get(url + f"/references/{missing}/download", headers=headers).status_code == 404
    download = client.get(url + f"/references/{rid}/download", headers=headers)
    assert download.status_code == 200
    assert download.content == images[1]
    assert download.headers["cache-control"].startswith("private")
    archived = client.patch(url, headers=headers, json={"status": "archived"})
    assert archived.status_code == 200
    assert archived.json()["status"] == "archived"
    assert client.get(url, headers=headers).json()["is_default"] is False


def test_preview_failure_is_persisted(
    client: TestClient, normal_user_token_headers: dict[str, str], monkeypatch
) -> None:
    from app.modules.brand_models import api

    def unavailable(*_args, **_kwargs):
        raise RuntimeError("simulated provider unavailable")

    monkeypatch.setattr(api, "generate_model_previews", unavailable)
    headers = normal_user_token_headers
    brand_id = _brand(client, headers)
    model = _create_model(client, headers, brand_id, "virtual")
    url = f"{settings.API_V1_STR}/brands/{brand_id}/models/{model['id']}"
    result = client.post(url + "/generate-previews", headers=headers)
    assert result.status_code == 502
    assert client.get(url, headers=headers).json()["status"] == "failed"
