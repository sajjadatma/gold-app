"""Lightweight product catalog queries.

Search, filters, sorting, pagination and derived readiness — deterministic
SQL only. No AI, no extra infrastructure. Catalog rows avoid loading full
creative histories; per-product aggregates are fetched in bounded queries.
"""

import uuid
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from enum import StrEnum
from typing import Any

from sqlalchemy import Numeric, String, and_, case, cast, exists, func, or_
from sqlalchemy.sql.elements import ColumnElement
from sqlmodel import Session, select

from app.modules.content.models import ContentDraft, DraftStatus
from app.modules.generations.models import (
    GeneratedAsset,
    GenerationRequest,
    GenerationStatus,
    IntegrityStatus,
)
from app.modules.products.models import Product, ProductImage, ProductStatus

# Persian/Arabic digit variants mapped to their Latin outputs, so the same
# same normalization used in Python can be applied to stored columns in SQL.
_DIGIT_TRANSLATE_SQL = ("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")

_SORTS = ("newest", "oldest", "name_asc", "name_desc", "price_asc", "price_desc")
_STATUSES = ("active", "archived", "all", "deleted")
_DEFAULT_PAGE_SIZE = 24
_DEFAULT_PAGE_SIZE = 24
_MAX_PAGE_SIZE = 60


class CatalogReadiness(StrEnum):
    MISSING_IMAGE = "missing_image"
    READY = "ready"
    PROCESSING = "processing"
    REVIEW_REQUIRED = "review_required"
    APPROVED = "approved"


def _fold(column: Any) -> Any:
    """Normalize stored text for search: Persian char variants, digits, case."""
    return func.upper(
        func.translate(
            func.replace(func.replace(column, "ي", "ی"), "ك", "ک"),
            _DIGIT_TRANSLATE_SQL[0],
            _DIGIT_TRANSLATE_SQL[1],
        )
    )


def fold_text(value: str) -> str:
    """Python counterpart of _fold for the incoming query text."""
    return (
        value.replace("ي", "ی")
        .replace("ك", "ک")
        .translate(str.maketrans(_DIGIT_TRANSLATE_SQL[0], _DIGIT_TRANSLATE_SQL[1]))
        .upper()
        .strip()
    )


def _search_condition(raw_query: str) -> ColumnElement[bool]:
    # Escape LIKE wildcards so merchant text is matched literally.
    needle = (
        fold_text(raw_query)
        .replace("\\", "\\\\")
        .replace("%", "\\%")
        .replace("_", "\\_")
    )
    pattern = f"%{needle}%"
    return or_(
        _fold(Product.name).ilike(pattern),
        _fold(Product.sku).ilike(pattern),
    )


def _has_image_condition() -> ColumnElement[bool]:
    return exists(
        select(1)
        .select_from(ProductImage)
        .where(
            ProductImage.product_id == Product.id,
            ProductImage.retired_at.is_(None),  # type: ignore[attr-defined]
        )
    )


def _processing_condition() -> ColumnElement[bool]:
    return exists(
        select(1)
        .select_from(GenerationRequest)
        .where(
            GenerationRequest.product_id == Product.id,
            GenerationRequest.status.in_(
                [
                    GenerationStatus.QUEUED.value,
                    GenerationStatus.PROCESSING.value,
                ]
            ),
        )
    )


def _review_condition() -> ColumnElement[bool]:
    return exists(
        select(1)
        .select_from(GeneratedAsset)
        .join(
            GenerationRequest,
            GeneratedAsset.generation_request_id == GenerationRequest.id,
        )
        .where(
            GenerationRequest.product_id == Product.id,
            GeneratedAsset.integrity_status == IntegrityStatus.NEEDS_REVIEW.value,
        )
    )


def _approved_condition() -> ColumnElement[bool]:
    return exists(
        select(1)
        .select_from(ContentDraft)
        .where(
            ContentDraft.product_id == Product.id,
            ContentDraft.status == DraftStatus.APPROVED.value,
        )
    )


def readiness_case() -> Any:
    """Primary display state; precedence: processing > review > missing > approved > ready."""
    processing = _processing_condition()
    review = _review_condition()
    has_image = _has_image_condition()
    approved = _approved_condition()
    return case(
        (processing, CatalogReadiness.PROCESSING.value),
        (review, CatalogReadiness.REVIEW_REQUIRED.value),
        (~has_image, CatalogReadiness.MISSING_IMAGE.value),
        (approved, CatalogReadiness.APPROVED.value),
        else_=CatalogReadiness.READY.value,
    )


def readiness_filter(value: str) -> ColumnElement[bool]:
    """Filter rows by the same precedence used in readiness_case()."""
    mapping = {
        CatalogReadiness.PROCESSING.value: _processing_condition(),
        CatalogReadiness.REVIEW_REQUIRED.value: _review_condition(),
        CatalogReadiness.APPROVED.value: and_(
            _approved_condition(),
            ~_processing_condition(),
            ~_review_condition(),
        ),
        CatalogReadiness.READY.value: and_(
            _has_image_condition(),
            ~_processing_condition(),
            ~_review_condition(),
            ~_approved_condition(),
        ),
        CatalogReadiness.MISSING_IMAGE.value: and_(
            ~_has_image_condition(),
            ~_processing_condition(),
            ~_review_condition(),
        ),
    }
    condition = mapping.get(value)
    if condition is None:
        raise ValueError(f"Unknown readiness filter: {value}")
    return condition


def _price_numeric() -> Any:
    """Numeric price sort key; non-numeric legacy rows sort last, not crash."""
    safe = cast(Product.price_amount, Numeric)
    return case(
        (
            Product.price_amount.op("~")(r"^\d{1,12}(\.\d{1,2})?$"),
            safe,
        ),
        else_=None,
    )


def _order_by(sort: str) -> list[Any]:
    if sort == "oldest":
        return [Product.created_at.asc()]
    if sort == "name_asc":
        return [_fold(Product.name).asc()]
    if sort == "name_desc":
        return [_fold(Product.name).desc()]
    if sort == "price_asc":
        # Group by currency (no conversion), sort numerically inside each group.
        return [
            Product.price_currency.asc().nulls_last(),
            _price_numeric().asc().nulls_last(),
        ]
    if sort == "price_desc":
        return [
            Product.price_currency.asc().nulls_last(),
            _price_numeric().desc().nulls_last(),
        ]
    return [Product.created_at.desc()]


def status_filter(value: str) -> ColumnElement[bool]:
    if value == "deleted":
        return and_(
            Product.status == ProductStatus.DELETED.value,
            Product.deleted_at > datetime.now(UTC) - timedelta(days=30),
        )
    if value == "archived":
        return Product.status == ProductStatus.ARCHIVED.value
    if value == "all":
        return Product.status.in_(
            [ProductStatus.ACTIVE.value, ProductStatus.ARCHIVED.value]
        )
    return Product.status == ProductStatus.ACTIVE.value


def _catalog_weight(weight: Any) -> str | None:
    if weight is None:
        return None
    return f"{Decimal(weight).normalize():f}"


def list_catalog(
    session: Session,
    brand_id: uuid.UUID,
    *,
    q: str | None,
    category: str | None,
    status: str,
    readiness: str | None,
    sort: str,
    page: int,
    page_size: int,
) -> tuple[list[dict[str, Any]], int, int, int]:
    """Return (items, count, page, page_size) for the lightweight catalog."""
    conditions: list[ColumnElement[bool]] = [Product.brand_id == brand_id]
    if q:
        conditions.append(_search_condition(q))
    if category:
        conditions.append(Product.category == category)
    conditions.append(status_filter(status))
    if readiness:
        conditions.append(readiness_filter(readiness))

    count = int(
        session.scalar(select(func.count()).select_from(Product).where(*conditions))
        or 0
    )

    rows = session.exec(
        select(Product, readiness_case().label("readiness"))
        .where(*conditions)
        .order_by(*_order_by(sort))
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    items: list[dict[str, Any]] = []
    product_ids = [product.id for product, _readiness in rows]
    image_stats: dict[uuid.UUID, tuple[int, uuid.UUID | None]] = {}
    generated_stats: dict[uuid.UUID, int] = {}
    if product_ids:
        generated_rows = session.exec(
            select(GeneratedAsset.product_id, func.count())
            .where(GeneratedAsset.product_id.in_(product_ids))  # type: ignore[attr-defined]
            .group_by(GeneratedAsset.product_id)
        ).all()
        generated_stats = {
            product_id: int(count) for product_id, count in generated_rows
        }
        # Postgres has no max(uuid); aggregate the primary id as text.
        primary_id = func.max(
            case(
                (ProductImage.is_primary.is_(True), cast(ProductImage.id, String)),
                else_=None,
            )
        )
        stats = session.exec(
            select(
                ProductImage.product_id,
                func.count().label("image_count"),
                primary_id,
            )
            .where(ProductImage.product_id.in_(product_ids))
            .where(ProductImage.retired_at.is_(None))  # type: ignore[attr-defined]
            .group_by(ProductImage.product_id)
        ).all()
        for product_id, image_count, primary in stats:
            image_stats[product_id] = (
                image_count,
                uuid.UUID(primary) if primary else None,
            )
        wanted = [
            primary for _count, primary in image_stats.values() if primary is not None
        ]
        primaries: dict[uuid.UUID, ProductImage] = {}
        if wanted:
            primaries = {
                image.id: image
                for image in session.exec(
                    select(ProductImage).where(ProductImage.id.in_(wanted))
                ).all()
            }

    for product, readiness_value in rows:
        image_count, primary_id_value = image_stats.get(product.id, (0, None))
        primary = primaries.get(primary_id_value) if primary_id_value else None
        items.append(
            {
                "id": product.id,
                "name": product.name,
                "sku": product.sku,
                "category": product.category,
                "price_amount": product.price_amount,
                "price_currency": product.price_currency,
                "weight_grams": _catalog_weight(product.weight_grams),
                "status": product.status,
                "deleted_at": product.deleted_at,
                "readiness": readiness_value,
                "image_count": image_count,
                "generated_count": generated_stats.get(product.id, 0),
                "primary_image": (
                    {
                        "id": primary.id,
                        "width": primary.width,
                        "height": primary.height,
                    }
                    if primary
                    else None
                ),
                "created_at": product.created_at,
                "updated_at": product.updated_at,
            }
        )
    return items, count, page, page_size
