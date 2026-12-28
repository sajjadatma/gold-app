"""Product association for brand-owned assets (attach / detach / library).

Association is organizational only: it never regenerates, never copies
files and never consumes credits. Cross-brand access is impossible.
"""

import io
import uuid

from fastapi.testclient import TestClient
from PIL import Image
from sqlmodel import Session, select

from app.core.config import settings
from app.core.db import engine
from app.modules.generations.models import GeneratedAsset, GenerationRequest


def _png(color: tuple[int, int, int] = (170, 140, 100)) -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", (900, 900), color).save(buffer, format="PNG")
    return buffer.getvalue()


def _brand(client: TestClient, headers: dict[str, str], name: str = "Attach Brand") -> str:
    response = client.post(
        f"{settings.API_V1_STR}/brands", headers=headers, json={"name": name}
    )
    assert response.status_code == 200
    return response.json()["id"]


def _product(client: TestClient, headers: dict[str, str], brand_id: str) -> str:
    product = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/products",
        headers=headers,
        json={"name": "Attached Ring", "category": "ring"},
    ).json()
    return product["id"]


def _standalone_image(client: TestClient, headers: dict[str, str], brand_id: str) -> str:
    upload = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/images",
        headers=headers,
        files=[("file", ("ring.png", _png(), "image/png"))],
    )
    assert upload.status_code == 200, upload.text
    return upload.json()["id"]


def _generate_standalone(
    client: TestClient, headers: dict[str, str], brand_id: str, image_id: str
) -> dict:
    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations",
        headers=headers,
        json={"source_image_id": image_id},
    )
    assert response.status_code == 200, response.text
    return response.json()


def _attach(
    client: TestClient,
    headers: dict[str, str],
    brand_id: str,
    product_id: str,
    payload: dict,
) -> object:
    return client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}/assets/attach",
        headers=headers,
        json=payload,
    )


def test_attach_original_and_generated_to_product(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    product_id = _product(client, normal_user_token_headers, brand_id)
    image_id = _standalone_image(client, normal_user_token_headers, brand_id)
    generation = _generate_standalone(
        client, normal_user_token_headers, brand_id, image_id
    )
    asset_id = generation["assets"][0]["id"]

    response = _attach(
        client,
        normal_user_token_headers,
        brand_id,
        product_id,
        {
            "original_image_ids": [image_id],
            "generated_asset_ids": [asset_id],
        },
    )
    assert response.status_code == 200, response.text
    result = response.json()
    assert result["attached_originals"] == 1
    assert result["attached_generated"] == 1

    # The original now belongs to the product; no regeneration happened.
    product = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}",
        headers=normal_user_token_headers,
    ).json()
    assert [image["id"] for image in product["images"]] == [image_id]

    with Session(engine) as session:
        asset = session.get(GeneratedAsset, uuid.UUID(asset_id))
        assert asset.product_id == uuid.UUID(product_id)
        request = session.get(GenerationRequest, asset.generation_request_id)
        # Provenance untouched: the request remembers it was standalone.
        assert request.product_id is None
        count = len(
            session.exec(
                select(GenerationRequest).where(
                    GenerationRequest.brand_id == uuid.UUID(brand_id)
                )
            ).all()
        )
        assert count == 1  # attach created no new generation

    # The product media tab lists the attached asset by association.
    media = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/library"
        f"?kind=generated&product_id={product_id}",
        headers=normal_user_token_headers,
    )
    assert media.status_code == 200
    assert [item["id"] for item in media.json()["data"]] == [asset_id]


def test_attach_is_idempotent(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    product_id = _product(client, normal_user_token_headers, brand_id)
    image_id = _standalone_image(client, normal_user_token_headers, brand_id)

    first = _attach(
        client,
        normal_user_token_headers,
        brand_id,
        product_id,
        {"original_image_ids": [image_id]},
    )
    assert first.status_code == 200
    second = _attach(
        client,
        normal_user_token_headers,
        brand_id,
        product_id,
        {"original_image_ids": [image_id]},
    )
    assert second.status_code == 200
    result = second.json()
    assert result["attached_originals"] == 0
    assert result["skipped_originals"] == 1

    product = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}",
        headers=normal_user_token_headers,
    ).json()
    assert len(product["images"]) == 1


def test_attach_skips_identical_copy_on_product(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    product_id = _product(client, normal_user_token_headers, brand_id)
    # Same bytes uploaded twice: once onto the product, once standalone.
    direct = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}/images",
        headers=normal_user_token_headers,
        files=[("file", ("ring.png", _png(), "image/png"))],
    )
    assert direct.status_code == 200
    duplicate_id = _standalone_image(client, normal_user_token_headers, brand_id)

    response = _attach(
        client,
        normal_user_token_headers,
        brand_id,
        product_id,
        {"original_image_ids": [duplicate_id]},
    )
    assert response.status_code == 200
    result = response.json()
    assert result["attached_originals"] == 0
    assert result["skipped_originals"] == 1


def test_attach_rejects_foreign_assets(
    client: TestClient,
    normal_user_token_headers: dict[str, str],
    superuser_token_headers: dict[str, str],
) -> None:
    owner_headers = superuser_token_headers
    owner_brand = _brand(client, owner_headers, "Foreign Owner")
    foreign_image = _standalone_image(client, owner_headers, owner_brand)

    outsider_brand = _brand(client, normal_user_token_headers, "Attach Outsider")
    product_id = _product(client, normal_user_token_headers, outsider_brand)
    response = _attach(
        client,
        normal_user_token_headers,
        outsider_brand,
        product_id,
        {"original_image_ids": [foreign_image]},
    )
    assert response.status_code == 404


def test_attach_rejects_archived_product(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    product_id = _product(client, normal_user_token_headers, brand_id)
    archived = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}/archive",
        headers=normal_user_token_headers,
    )
    assert archived.status_code == 200
    image_id = _standalone_image(client, normal_user_token_headers, brand_id)
    response = _attach(
        client,
        normal_user_token_headers,
        brand_id,
        product_id,
        {"original_image_ids": [image_id]},
    )
    assert response.status_code == 400


def test_detach_original_returns_image_to_library(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    product_id = _product(client, normal_user_token_headers, brand_id)
    image_id = _standalone_image(client, normal_user_token_headers, brand_id)
    attached = _attach(
        client,
        normal_user_token_headers,
        brand_id,
        product_id,
        {"original_image_ids": [image_id]},
    )
    assert attached.status_code == 200

    detached = client.delete(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}/assets/original/{image_id}",
        headers=normal_user_token_headers,
    )
    assert detached.status_code == 204

    product = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}",
        headers=normal_user_token_headers,
    ).json()
    assert product["images"] == []

    library = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/library?association=standalone",
        headers=normal_user_token_headers,
    )
    assert library.status_code == 200
    assert [item["id"] for item in library.json()["data"]] == [image_id]

    # Re-attaching works after detaching.
    again = _attach(
        client,
        normal_user_token_headers,
        brand_id,
        product_id,
        {"original_image_ids": [image_id]},
    )
    assert again.status_code == 200
    assert again.json()["attached_originals"] == 1


def test_detach_promotes_next_primary(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    product_id = _product(client, normal_user_token_headers, brand_id)
    first = _standalone_image(client, normal_user_token_headers, brand_id)
    client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/images",
        headers=normal_user_token_headers,
        files=[("file", ("other.png", _png(color=(20, 30, 40)), "image/png"))],
    )
    library = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/library?association=standalone",
        headers=normal_user_token_headers,
    ).json()
    ids = [item["id"] for item in library["data"]]
    assert len(ids) == 2
    second_id = next(item for item in ids if item != first)

    _attach(
        client,
        normal_user_token_headers,
        brand_id,
        product_id,
        {"original_image_ids": [first, second_id]},
    )
    product = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}",
        headers=normal_user_token_headers,
    ).json()
    attached = [image for image in product["images"] if not image["retired"]]
    primary = next(image for image in attached if image["is_primary"])

    detached = client.delete(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}/assets/original/{primary['id']}",
        headers=normal_user_token_headers,
    )
    assert detached.status_code == 204
    product = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}",
        headers=normal_user_token_headers,
    ).json()
    remaining = [image for image in product["images"] if not image["retired"]]
    assert len(remaining) == 1
    assert remaining[0]["is_primary"] is True


def test_library_lists_kinds_and_associations(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    product_id = _product(client, normal_user_token_headers, brand_id)
    image_id = _standalone_image(client, normal_user_token_headers, brand_id)
    generation = _generate_standalone(
        client, normal_user_token_headers, brand_id, image_id
    )
    asset_id = generation["assets"][0]["id"]
    _attach(
        client,
        normal_user_token_headers,
        brand_id,
        product_id,
        {"generated_asset_ids": [asset_id]},
    )

    everything = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/library",
        headers=normal_user_token_headers,
    )
    assert everything.status_code == 200
    items = everything.json()["data"]
    kinds = {item["kind"] for item in items}
    assert kinds == {"original", "generated"}

    originals = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/library?kind=original",
        headers=normal_user_token_headers,
    ).json()
    assert [item["id"] for item in originals["data"]] == [image_id]

    product_bound = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/library?association=product",
        headers=normal_user_token_headers,
    ).json()
    assert [item["id"] for item in product_bound["data"]] == [asset_id]

    standalone = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/library?association=standalone",
        headers=normal_user_token_headers,
    ).json()
    assert [item["id"] for item in standalone["data"]] == [image_id]


def test_library_is_brand_scoped(
    client: TestClient,
    normal_user_token_headers: dict[str, str],
    superuser_token_headers: dict[str, str],
) -> None:
    owner_headers = superuser_token_headers
    owner_brand = _brand(client, owner_headers, "Library Owner")
    _standalone_image(client, owner_headers, owner_brand)

    outsider_brand = _brand(client, normal_user_token_headers, "Library Outsider")
    response = client.get(
        f"{settings.API_V1_STR}/brands/{outsider_brand}/assets",
        headers=normal_user_token_headers,
    )
    assert response.status_code == 200
    assert response.json()["data"] == []
    assert response.json()["count"] == 0
