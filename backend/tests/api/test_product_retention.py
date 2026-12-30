import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from threading import Event

from fastapi.testclient import TestClient
from sqlmodel import Session, select

from app.core.db import engine
from app.modules.products.models import Product, ProductImage
from app.modules.products.retention import purge_expired_products
from app.workers.maintenance import purge_expired_products_task
from app.workers.tasks import WorkerSettings
from tests.api.test_products import _brand, _product


def test_retention_only_purges_expired_trash_and_preserves_media(
    client: TestClient, normal_user_token_headers: dict[str, str], db: Session
) -> None:
    headers = normal_user_token_headers
    brand = _brand(client, headers)
    ids = [
        uuid.UUID(_product(client, headers, brand, name=f"Item {i}")["id"])
        for i in range(4)
    ]
    now = datetime.now(UTC)
    for product_id, status, deleted_at in [
        (ids[0], "deleted", now - timedelta(days=30, seconds=1)),
        (ids[1], "deleted", now - timedelta(days=30)),
        (ids[2], "deleted", now - timedelta(days=30) + timedelta(seconds=1)),
        (ids[3], "active", now - timedelta(days=31)),
    ]:
        product = db.get(Product, product_id)
        assert product is not None
        product.status = status
        product.deleted_at = deleted_at
        db.add(product)
    image = ProductImage(
        brand_id=uuid.UUID(brand),
        product_id=ids[0],
        storage_key=f"test/{uuid.uuid4()}.png",
        content_type="image/png",
    )
    db.add(image)
    db.commit()
    image_id = image.id

    assert purge_expired_products(db, now=now) >= 2
    db.expire_all()
    assert db.get(Product, ids[0]) is None
    assert db.get(Product, ids[1]) is None
    assert db.get(Product, ids[2]) is not None
    assert db.get(Product, ids[3]) is not None
    retained = db.get(ProductImage, image_id)
    assert retained is not None and retained.product_id is None
    assert purge_expired_products(db, now=now) == 0


def test_retention_is_scheduled_on_worker_startup_and_hourly() -> None:
    job = next(
        job
        for job in WorkerSettings.cron_jobs
        if job.coroutine is purge_expired_products_task
    )
    assert job.run_at_startup
    assert job.minute == 0


def test_retention_does_not_remove_concurrently_restored_product(
    client: TestClient, normal_user_token_headers: dict[str, str], db: Session
) -> None:
    brand = _brand(client, normal_user_token_headers)
    product_id = uuid.UUID(_product(client, normal_user_token_headers, brand)["id"])
    product = db.get(Product, product_id)
    assert product is not None
    product.status = "deleted"
    product.deleted_at = datetime.now(UTC) - timedelta(days=31)
    db.add(product)
    db.commit()
    started = Event()

    def cleanup() -> None:
        with Session(engine) as session:
            started.set()
            purge_expired_products(session)

    with Session(engine) as restoration, ThreadPoolExecutor(max_workers=1) as pool:
        locked = restoration.exec(
            select(Product).where(Product.id == product_id).with_for_update()
        ).one()
        locked.status = "active"
        locked.deleted_at = None
        restoration.add(locked)
        restoration.flush()
        future = pool.submit(cleanup)
        assert started.wait(5)
        restoration.commit()
        future.result(timeout=10)

    db.expire_all()
    restored = db.get(Product, product_id)
    assert restored is not None and restored.status == "active"
