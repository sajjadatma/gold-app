"""Product registration and media services.

Deterministic helpers only: automatic SKU allocation from a database
sequence, idempotent creation, source-image hashing/retirement. No AI.
"""

import hashlib
import json
import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import text
from sqlmodel import Session, func, select

from app.modules.products.models import Product, ProductImage
from app.modules.products.normalization import normalize_sku

SKU_PREFIX = "ZN"
# Retry budget when a sequence-generated SKU collides with a merchant-chosen
# SKU inside the same brand (verified against the uniqueness index).
_SKU_ATTEMPTS = 8


def generate_sku(session: Session, brand_id: uuid.UUID, custom: str | None) -> str:
    """Return a unique SKU for the brand: merchant value or ZN-NNNNNN."""
    if custom is not None:
        return custom
    for _attempt in range(_SKU_ATTEMPTS):
        next_value = session.execute(
            text("SELECT nextval('product_sku_seq')")
        ).scalar_one()
        candidate = f"{SKU_PREFIX}-{int(next_value):06d}"
        taken = session.exec(
            select(func.count())
            .select_from(Product)
            .where(
                Product.brand_id == brand_id,
                Product.sku_normalized == normalize_sku(candidate),
            )
        ).first()
        count = int(taken) if taken is not None else 0
        if count == 0:
            return candidate
    raise RuntimeError("Could not allocate a unique SKU")


def creation_request_digest(
    payload: dict[str, Any], creation_request_id: str
) -> str:
    """Stable digest of the registration payload for idempotency checks."""
    canonical = json.dumps(payload, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(f"{creation_request_id}:{canonical}".encode()).hexdigest()


def find_existing_product(
    session: Session,
    brand_id: uuid.UUID,
    created_by_id: uuid.UUID,
    creation_request_id: uuid.UUID,
) -> Product | None:
    """Idempotent lookup: the product created by an earlier identical request."""
    return session.exec(
        select(Product).where(
            Product.brand_id == brand_id,
            Product.created_by_id == created_by_id,
            Product.creation_request_id == creation_request_id,
        )
    ).first()


def sync_sku_normalized(product: Product) -> None:
    product.sku_normalized = normalize_sku(product.sku)


def image_content_hash(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def active_images(session: Session, product_id: uuid.UUID) -> list[ProductImage]:
    return list(
        session.exec(
            select(ProductImage)
            .where(ProductImage.product_id == product_id)
            .where(ProductImage.retired_at.is_(None))  # type: ignore[attr-defined]
            .order_by(ProductImage.sort_order, ProductImage.created_at)  # type: ignore[attr-defined]
        ).all()
    )


def all_images(session: Session, product_id: uuid.UUID) -> list[ProductImage]:
    return list(
        session.exec(
            select(ProductImage)
            .where(ProductImage.product_id == product_id)
            .order_by(ProductImage.sort_order, ProductImage.created_at)  # type: ignore[attr-defined]
        ).all()
    )


def find_duplicate_hash(
    session: Session, product_id: uuid.UUID, content_hash: str
) -> ProductImage | None:
    return session.exec(
        select(ProductImage)
        .where(ProductImage.product_id == product_id)
        .where(ProductImage.retired_at.is_(None))  # type: ignore[attr-defined]
        .where(ProductImage.content_hash == content_hash)  # type: ignore[attr-defined]
    ).first()


def find_standalone_duplicate(
    session: Session, brand_id: uuid.UUID, content_hash: str
) -> ProductImage | None:
    return session.exec(
        select(ProductImage)
        .where(ProductImage.brand_id == brand_id)  # type: ignore[attr-defined]
        .where(ProductImage.product_id.is_(None))  # type: ignore[attr-defined]
        .where(ProductImage.retired_at.is_(None))  # type: ignore[attr-defined]
        .where(ProductImage.content_hash == content_hash)  # type: ignore[attr-defined]
    ).first()


def next_sort_order(session: Session, product_id: uuid.UUID) -> int:
    count = session.exec(
        select(func.count())
        .select_from(ProductImage)
        .where(ProductImage.product_id == product_id)  # type: ignore[attr-defined]
    ).one()
    return int(count)


def retire_image(
    session: Session, product: Product, image: ProductImage, *, now: datetime
) -> None:
    """Soft-remove an image, promoting a replacement primary if needed."""
    was_primary = image.is_primary
    image.retired_at = now
    image.is_primary = False
    session.add(image)
    session.flush()
    if was_primary:
        remaining = active_images(session, product.id)
        if remaining:
            remaining[0].is_primary = True
            session.add(remaining[0])
    product.updated_at = now
    session.add(product)


def replace_image(
    session: Session,
    product: Product,
    old_image: ProductImage,
    new_image: ProductImage,
    *,
    now: datetime,
) -> None:
    """Swap a source photo without losing historical references."""
    if old_image.is_primary:
        old_image.is_primary = False
        new_image.is_primary = True
    old_image.retired_at = now
    session.add(old_image)
    session.flush()
    session.add(new_image)
    product.updated_at = now
    session.add(product)


def product_has_active_image(session: Session, product_id: uuid.UUID) -> bool:
    statement = (
        select(func.count())
        .select_from(ProductImage)
        .where(ProductImage.product_id == product_id)
        .where(ProductImage.retired_at.is_(None))  # type: ignore[attr-defined]
    )
    count = session.exec(statement).first()
    return bool(count and int(count) > 0)
