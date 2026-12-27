"""Standalone generations: upload → generate → refine without any product.

A brand with zero products and no active profile can still generate from a
directly uploaded photo. Product-based behavior is unchanged.
"""

import io
import uuid

from fastapi.testclient import TestClient
from PIL import Image
from sqlmodel import Session, select

from app.core.config import settings
from app.core.db import engine
from app.modules.generations.models import GenerationRequest
from app.modules.products.models import ProductImage


def _png(color: tuple[int, int, int] = (170, 140, 100)) -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", (900, 900), color).save(buffer, format="PNG")
    return buffer.getvalue()


def _brand(client: TestClient, headers: dict[str, str], name: str = "Quick Studio") -> str:
    response = client.post(
        f"{settings.API_V1_STR}/brands", headers=headers, json={"name": name}
    )
    assert response.status_code == 200
    return response.json()["id"]


def _standalone_image(client: TestClient, headers: dict[str, str], brand_id: str) -> str:
    upload = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/images",
        headers=headers,
        files=[("file", ("ring.png", _png(), "image/png"))],
    )
    assert upload.status_code == 200, upload.text
    return upload.json()["id"]


def _generate(
    client: TestClient,
    headers: dict[str, str],
    brand_id: str,
    payload: dict,
) -> object:
    return client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations",
        headers=headers,
        json=payload,
    )


def test_standalone_generation_without_product_or_profile(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    image_id = _standalone_image(client, normal_user_token_headers, brand_id)

    response = _generate(
        client,
        normal_user_token_headers,
        brand_id,
        {"source_image_id": image_id, "mode": "studio", "aspect_ratio": "4:5"},
    )
    assert response.status_code == 200, response.text
    generation = response.json()
    assert generation["status"] == "completed"
    assert generation["product_id"] is None
    assert generation["brand_profile_id"] is None
    assert len(generation["assets"]) == 1
    asset = generation["assets"][0]
    assert asset["product_id"] is None

    download = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations/assets/{asset['id']}/download",
        headers=normal_user_token_headers,
    )
    assert download.status_code == 200


def test_standalone_generation_requires_source_image(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    response = _generate(
        client, normal_user_token_headers, brand_id, {"mode": "studio"}
    )
    assert response.status_code == 400


def test_standalone_generation_rejects_foreign_image(
    client: TestClient,
    normal_user_token_headers: dict[str, str],
    superuser_token_headers: dict[str, str],
) -> None:
    owner_headers = superuser_token_headers
    owner_brand = _brand(client, owner_headers, "Owner Brand")
    foreign_image = _standalone_image(client, owner_headers, owner_brand)

    outsider_brand = _brand(client, normal_user_token_headers, "Outsider Brand")
    response = _generate(
        client,
        normal_user_token_headers,
        outsider_brand,
        {"source_image_id": foreign_image},
    )
    assert response.status_code == 404


def test_standalone_generation_rejects_retired_image(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    image_id = _standalone_image(client, normal_user_token_headers, brand_id)
    # Standalone images cannot be retired through the product routes; simulate
    # retirement directly and confirm generation refuses to use them.
    with Session(engine) as session:
        image = session.get(ProductImage, uuid.UUID(image_id))
        image.retired_at = image.created_at
        session.add(image)
        session.commit()

    response = _generate(
        client, normal_user_token_headers, brand_id, {"source_image_id": image_id}
    )
    assert response.status_code == 400


def test_duplicate_client_request_id_returns_original(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    image_id = _standalone_image(client, normal_user_token_headers, brand_id)
    identity = "11111111-1111-1111-1111-111111111111"

    first = _generate(
        client,
        normal_user_token_headers,
        brand_id,
        {"source_image_id": image_id, "client_request_id": identity},
    )
    assert first.status_code == 200
    second = _generate(
        client,
        normal_user_token_headers,
        brand_id,
        {"source_image_id": image_id, "client_request_id": identity},
    )
    assert second.status_code == 200
    assert second.json()["id"] == first.json()["id"]

    with Session(engine) as session:
        rows = session.exec(
            select(GenerationRequest).where(
                GenerationRequest.brand_id == uuid.UUID(brand_id),
                GenerationRequest.client_request_id == uuid.UUID(identity),
            )
        ).all()
        assert len(rows) == 1


def test_standalone_generation_uses_active_profile(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    upload = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/imports",
        headers=normal_user_token_headers,
        files=[("files", ("hero.png", _png(), "image/png"))],
    )
    assert upload.status_code == 200
    profile = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/imports/{upload.json()['id']}/analyze",
        headers=normal_user_token_headers,
    )
    assert profile.status_code == 200
    activated = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/profile/{profile.json()['id']}/activate",
        headers=normal_user_token_headers,
    )
    assert activated.status_code == 200

    image_id = _standalone_image(client, normal_user_token_headers, brand_id)
    response = _generate(
        client, normal_user_token_headers, brand_id, {"source_image_id": image_id}
    )
    assert response.status_code == 200
    assert response.json()["brand_profile_id"] == profile.json()["id"]


def test_on_model_requires_model_even_standalone(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    image_id = _standalone_image(client, normal_user_token_headers, brand_id)
    response = _generate(
        client,
        normal_user_token_headers,
        brand_id,
        {"source_image_id": image_id, "mode": "on_model"},
    )
    assert response.status_code == 400


def test_standalone_edit_refines_generated_asset(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    image_id = _standalone_image(client, normal_user_token_headers, brand_id)
    generation = _generate(
        client, normal_user_token_headers, brand_id, {"source_image_id": image_id}
    ).json()
    asset_id = generation["assets"][0]["id"]

    refined = _generate(
        client,
        normal_user_token_headers,
        brand_id,
        {
            "mode": "edit",
            "source_asset_id": asset_id,
            "edit_instruction": "Warmer lighting, soft shadows",
        },
    )
    assert refined.status_code == 200, refined.text
    refined_generation = refined.json()
    assert refined_generation["status"] == "completed"
    assert refined_generation["product_id"] is None


def test_standalone_generation_appears_in_brand_history(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    image_id = _standalone_image(client, normal_user_token_headers, brand_id)
    generation = _generate(
        client, normal_user_token_headers, brand_id, {"source_image_id": image_id}
    ).json()

    history = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations?unassigned=true",
        headers=normal_user_token_headers,
    )
    assert history.status_code == 200
    ids = [item["id"] for item in history.json()["data"]]
    assert generation["id"] in ids
