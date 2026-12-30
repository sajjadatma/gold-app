import uuid
from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient
from sqlmodel import Session

from app.core.config import settings
from app.core.db import engine
from app.modules.products.models import Product, ProductImage
from tests.api.test_brands import _create_user_and_headers
from tests.api.test_products import _brand, _product


def test_permanent_deletion_requires_trash_and_membership(
    client: TestClient, normal_user_token_headers: dict[str, str], db: Session
) -> None:
    headers = normal_user_token_headers
    brand_id = _brand(client, headers)
    product_id = _product(client, headers, brand_id)["id"]
    image = ProductImage(
        brand_id=uuid.UUID(brand_id),
        product_id=uuid.UUID(product_id),
        storage_key=f"test/{uuid.uuid4()}.png",
        content_type="image/png",
    )
    db.add(image)
    db.commit()
    image_id = image.id
    item = f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}"
    _, other = _create_user_and_headers(client, db)
    assert client.delete(item + "/permanent", headers=other).status_code == 404
    assert client.delete(item + "/permanent", headers=headers).status_code == 409
    assert client.delete(item, headers=headers).status_code == 200
    assert client.delete(item + "/permanent", headers=other).status_code == 404
    assert client.delete(item + "/permanent", headers=headers).status_code == 204
    db.expire_all()
    retained = db.get(ProductImage, image_id)
    assert retained is not None and retained.product_id is None
    assert client.get(item, headers=headers).status_code == 404
    assert client.post(item + "/restore", headers=headers).status_code == 404


def test_delete_restore_and_isolation(
    client: TestClient, normal_user_token_headers: dict[str, str], db: Session
) -> None:
    headers = normal_user_token_headers
    brand_id = _brand(client, headers)
    product_id = _product(client, headers, brand_id)["id"]
    base = f"{settings.API_V1_STR}/brands/{brand_id}/products"
    item = f"{base}/{product_id}"
    _, other = _create_user_and_headers(client, db)
    assert client.delete(item, headers=other).status_code == 404
    assert client.post(item + "/archive", headers=headers).status_code == 200
    deleted = client.delete(item, headers=headers)
    assert deleted.status_code == 200
    first = deleted.json()["deleted_at"]
    assert first and deleted.json()["status"] == "deleted"
    assert client.delete(item, headers=headers).json()["deleted_at"] == first
    assert (
        client.get(base, headers=headers, params={"include_archived": True}).json()[
            "count"
        ]
        == 0
    )
    assert (
        client.get(
            base + "/catalog", headers=headers, params={"status": "deleted"}
        ).json()["count"]
        == 1
    )
    assert (
        client.patch(item, headers=headers, json={"name": "changed"}).status_code == 409
    )
    assert (
        client.post(item + "/images/reorder", headers=headers, json=[]).status_code
        == 409
    )
    restored = client.post(item + "/restore", headers=headers)
    assert restored.status_code == 200 and restored.json()["status"] == "archived"
    assert restored.json()["deleted_at"] is None
    assert client.delete(item, headers=headers).status_code == 200
    with Session(engine) as session:
        product = session.get(Product, uuid.UUID(product_id))
        assert product is not None
        product.deleted_at = datetime.now(UTC) - timedelta(days=30, seconds=1)
        session.add(product)
        session.commit()
    snapshot = client.get(item, headers=headers).json()
    assert snapshot["status"] == "deleted", snapshot
    assert (
        datetime.fromisoformat(snapshot["deleted_at"]).year < datetime.now(UTC).year + 1
    )
    assert client.post(item + "/restore", headers=headers).status_code == 410
    assert (
        client.get(
            base + "/catalog", headers=headers, params={"status": "deleted"}
        ).json()["count"]
        == 0
    )
