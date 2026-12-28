"""Source photo lifecycle: upload, duplicate detection, retire, replace."""

import io
import urllib.parse

from fastapi.testclient import TestClient
from PIL import Image

from app.core.config import settings


def _png(size: tuple[int, int] = (1000, 1000), color=(180, 150, 110)) -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", size, color).save(buffer, format="PNG")
    return buffer.getvalue()


def _brand(client: TestClient, headers: dict[str, str]) -> str:
    response = client.post(
        f"{settings.API_V1_STR}/brands", headers=headers, json={"name": "Media Brand"}
    )
    assert response.status_code == 200
    return response.json()["id"]


def _product(client: TestClient, headers: dict[str, str], brand_id: str) -> dict:
    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/products",
        headers=headers,
        json={"name": "Media Ring", "category": "ring"},
    )
    assert response.status_code == 200
    return response.json()


def _upload(
    client: TestClient,
    headers: dict[str, str],
    brand_id: str,
    product_id: str,
    data: bytes,
    filename: str = "ring.png",
) -> object:
    return client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}/images",
        headers=headers,
        files=[("file", (filename, data, "image/png"))],
    )


def _catalog(client: TestClient, headers: dict[str, str], brand_id: str, **params) -> dict:
    query = urllib.parse.urlencode({k: v for k, v in params.items() if v is not None})
    response = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/catalog?{query}",
        headers=headers,
    )
    assert response.status_code == 200
    return response.json()


def test_retire_promotes_next_primary(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    product = _product(client, normal_user_token_headers, brand_id)
    product_id = product["id"]
    first = _upload(client, normal_user_token_headers, brand_id, product_id, _png())
    assert first.status_code == 200
    second = _upload(
        client, normal_user_token_headers, brand_id, product_id, _png(color=(10, 20, 30)), "second.png"
    )
    assert second.status_code == 200

    first_id = first.json()["images"][0]["id"]
    retired = client.delete(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}/images/{first_id}",
        headers=normal_user_token_headers,
    )
    assert retired.status_code == 200
    images = retired.json()["images"]
    assert len(images) == 2  # retired image stays visible with the flag
    retired_row = next(image for image in images if image["id"] == first_id)
    assert retired_row["retired"] is True
    promoted = next(image for image in images if image["retired"] is False)
    assert promoted["is_primary"] is True

    # Retiring again is a conflict.
    again = client.delete(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}/images/{first_id}",
        headers=normal_user_token_headers,
    )
    assert again.status_code == 409


def test_retiring_last_image_clears_primary(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    product = _product(client, normal_user_token_headers, brand_id)
    product_id = product["id"]
    upload = _upload(client, normal_user_token_headers, brand_id, product_id, _png())
    image_id = upload.json()["images"][0]["id"]
    retired = client.delete(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}/images/{image_id}",
        headers=normal_user_token_headers,
    )
    assert retired.status_code == 200
    assert retired.json()["images"][0]["retired"] is True
    catalog = _catalog(client, normal_user_token_headers, brand_id)
    assert catalog["data"][0]["readiness"] == "missing_image"
    assert catalog["data"][0]["image_count"] == 0

    # Generation is refused without an active source image.
    generation = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations",
        headers=normal_user_token_headers,
        json={"product_id": product_id, "mode": "studio"},
    )
    assert generation.status_code == 400


def test_replace_keeps_history_and_primary(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    product = _product(client, normal_user_token_headers, brand_id)
    product_id = product["id"]
    upload = _upload(client, normal_user_token_headers, brand_id, product_id, _png())
    old_id = upload.json()["images"][0]["id"]

    replaced = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}/images/{old_id}/replace",
        headers=normal_user_token_headers,
        files=[("file", ("new.png", _png(color=(200, 100, 50)), "image/png"))],
    )
    assert replaced.status_code == 200
    images = replaced.json()["images"]
    assert len(images) == 2
    old_row = next(image for image in images if image["id"] == old_id)
    assert old_row["retired"] is True
    new_row = next(image for image in images if image["retired"] is False)
    assert new_row["is_primary"] is True

    # The retired (historical) record is still downloadable for past
    # generation references.
    download = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}/images/{old_id}/download",
        headers=normal_user_token_headers,
    )
    assert download.status_code == 200

    # Duplicate of another active image is rejected on replace too.
    duplicate = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}/images/{old_id}/replace",
        headers=normal_user_token_headers,
        files=[("file", ("dupe.png", _png(color=(200, 100, 50)), "image/png"))],
    )
    assert duplicate.status_code == 409
