"""Purge trashed products after the recovery window."""

from datetime import UTC, datetime, timedelta

from sqlalchemy import delete
from sqlmodel import Session

from app.modules.products.models import Product, ProductStatus


def purge_expired_products(session: Session, *, now: datetime | None = None) -> int:
    cutoff = (now or datetime.now(UTC)) - timedelta(days=30)
    # PostgreSQL checks the predicate after acquiring each row lock, so a
    # concurrent restore cannot be deleted after it changes the status.
    result = session.execute(
        delete(Product).where(
            Product.status == ProductStatus.DELETED.value,
            Product.deleted_at.is_not(None),
            Product.deleted_at <= cutoff,
        )
    )
    session.commit()
    return result.rowcount
