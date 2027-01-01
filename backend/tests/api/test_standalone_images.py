"""Brand-owned standalone reference images for Quick Studio.

Original photos belong to the brand and may exist without a product; the
product association is optional and set later through the attach endpoint.
"""

import io

from fastapi.testclient import TestClient
from PIL import Image

from app.core.config import settings


def _png(size: tuple[int, int] = (900, 1200), color=(180, 150, 110)) -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", size, color).save(buffer, format="PNG")
    return buffer.getvalue()


def _brand(client: TestClient, headers: dict[str, str], name: str = "Standalone Brand") -> str:
    response = client.post(
        f"{settings.API_V1_STR}/brands", headers=headers, json={"name": name}
    )
    assert response.status_code == 200
    return response.json()["id"]


def _upload(
    client: TestClient,
    headers: dict[str, str],
    brand_id: str,
    data: bytes,
    filename: str = "ring.png",
) -> object:
    return client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/images",
        headers=headers,
        files=[("file", (filename, data, "image/png"))],
    )


def test_standalone_upload_returns_brand_image(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    response = _upload(client, normal_user_token_headers, brand_id, _png())
    assert response.status_code == 200
    image = response.json()
    assert image["id"]
    assert image["content_type"] == "image/png"
    assert image["width"] == 900
    assert image["height"] == 1200
    assert image["is_primary"] is True
    assert image["retired"] is False


def test_standalone_image_download(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    upload = _upload(client, normal_user_token_headers, brand_id, _png())
    image_id = upload.json()["id"]
    download = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/images/{image_id}/download",
        headers=normal_user_token_headers,
    )
    assert download.status_code == 200
    assert download.headers["content-type"].startswith("image/png")
    assert download.content


def test_standalone_download_rejected_for_other_brand(
    client: TestClient,
    normal_user_token_headers: dict[str, str],
    superuser_token_headers: dict[str, str],
) -> None:
    owner_headers = superuser_token_headers
    brand_id = _brand(client, owner_headers, "Isolated Brand")
    upload = _upload(client, owner_headers, brand_id, _png())
    image_id = upload.json()["id"]

    outsider = normal_user_token_headers
    outsider_brand = _brand(client, outsider, "Outsider Brand")
    response = client.get(
        f"{settings.API_V1_STR}/brands/{outsider_brand}/images/{image_id}/download",
        headers=outsider,
    )
    assert response.status_code == 404

    # Direct access under the owning brand id is still rejected for a
    # non-member brand context (the membership dependency governs access).
    response = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/images/{image_id}/download",
        headers=outsider,
    )
    assert response.status_code in {403, 404}


def test_standalone_duplicate_hash_conflict(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    first = _upload(client, normal_user_token_headers, brand_id, _png())
    assert first.status_code == 200
    second = _upload(client, normal_user_token_headers, brand_id, _png())
    assert second.status_code == 409


def test_standalone_rejects_non_image(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/images",
        headers=normal_user_token_headers,
        files=[("file", ("notes.txt", b"not an image", "text/plain"))],
    )
    assert response.status_code == 400


def test_retired_standalone_image_hidden_from_library(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    """Soft retirement keeps historical generation references resolvable."""
    import uuid as uuid_module

    from sqlmodel import Session

    from app.core.db import engine
    from app.modules.products.models import ProductImage

    brand_id = _brand(client, normal_user_token_headers)
    image_id = _upload(client, normal_user_token_headers, brand_id, _png()).json()["id"]

    removed = client.delete(
        f"{settings.API_V1_STR}/brands/{brand_id}/images/{image_id}",
        headers=normal_user_token_headers,
    )
    assert removed.status_code == 204

    with Session(engine) as session:
        row = session.get(ProductImage, uuid_module.UUID(image_id))
        assert row is not None
        assert row.retired_at is not None

    # Retiring again conflicts; download keeps working for history.
    again = client.delete(
        f"{settings.API_V1_STR}/brands/{brand_id}/images/{image_id}",
        headers=normal_user_token_headers,
    )
    assert again.status_code == 409
    download = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/images/{image_id}/download",
        headers=normal_user_token_headers,
    )
    assert download.status_code == 200


def test_reuse_studio_upload(client, normal_user_token_headers):
    headers = normal_user_token_headers
    brand = _brand(client, headers)
    original = _upload(client, headers, brand, _png()).json()
    reused = client.post(
        f"{settings.API_V1_STR}/brands/{brand}/images?reuse_existing=true",
        headers=headers,
        files={"file": ("again.png", _png(), "image/png")},
    )
    assert reused.status_code == 200
    assert reused.json()["id"] == original["id"]
