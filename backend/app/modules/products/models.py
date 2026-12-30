import uuid
from datetime import UTC, datetime
from decimal import Decimal
from enum import StrEnum
from typing import Any

from sqlalchemy import JSON, Column, DateTime, Numeric
from sqlmodel import Field, SQLModel


def utcnow() -> datetime:
    return datetime.now(UTC)


class ProductCategory(StrEnum):
    RING = "ring"
    NECKLACE = "necklace"
    BRACELET = "bracelet"
    EARRINGS = "earrings"
    SET = "set"
    PENDANT = "pendant"
    OTHER = "other"


class ProductStatus(StrEnum):
    ACTIVE = "active"
    ARCHIVED = "archived"
    DELETED = "deleted"


class QualityStatus(StrEnum):
    OK = "ok"
    WARNING = "warning"
    BLOCKED = "blocked"


class Product(SQLModel, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    brand_id: uuid.UUID = Field(foreign_key="brand.id", index=True, ondelete="CASCADE")
    name: str = Field(max_length=255)
    sku: str | None = Field(default=None, max_length=128)
    # Normalized mirror of sku (digits folded, uppercased) enforcing
    # brand-scoped uniqueness; kept in sync by the service layer.
    sku_normalized: str | None = Field(default=None, max_length=128)
    category: str = Field(default=ProductCategory.OTHER.value, max_length=32)
    metal_type: str | None = Field(default=None, max_length=128)
    metal_color: str | None = Field(default=None, max_length=128)
    stone_type: str | None = Field(default=None, max_length=128)
    description: str | None = Field(default=None, max_length=2000)
    integrity_notes: str | None = Field(default=None, max_length=2000)
    price_amount: str | None = Field(default=None, max_length=32)
    price_currency: str | None = Field(default=None, max_length=8)
    manufacturing_fee_type: str | None = Field(default=None, max_length=16)
    manufacturing_fee_amount: Decimal | None = Field(
        default=None, sa_column=Column(Numeric(14, 2))
    )
    tax_type: str | None = Field(default=None, max_length=16)
    tax_amount: Decimal | None = Field(default=None, sa_column=Column(Numeric(14, 2)))
    weight_grams: Decimal | None = Field(default=None, sa_column=Column(Numeric(10, 3)))
    metal_purity: str | None = Field(default=None, max_length=32)
    size: str | None = Field(default=None, max_length=64)
    status: str = Field(default=ProductStatus.ACTIVE.value, max_length=32)
    deleted_at: datetime | None = Field(
        default=None, sa_column=Column(DateTime(timezone=True), nullable=True)
    )
    deleted_previous_status: str | None = Field(default=None, max_length=32)
    # Registration idempotency: client-generated request identity, scoped to
    # the creator. A retry with the same identity returns the first product.
    creation_request_id: uuid.UUID | None = Field(default=None, index=True)
    creation_request_digest: str | None = Field(default=None, max_length=64)
    created_by_id: uuid.UUID | None = Field(
        default=None, foreign_key="user.id", ondelete="SET NULL"
    )
    created_at: datetime = Field(default_factory=utcnow)
    updated_at: datetime = Field(default_factory=utcnow)


class ProductImage(SQLModel, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    # The brand always owns the file; product_id is an optional organizational
    # association (standalone Quick Studio uploads have none).
    brand_id: uuid.UUID = Field(foreign_key="brand.id", index=True, ondelete="CASCADE")
    product_id: uuid.UUID | None = Field(
        default=None, foreign_key="product.id", ondelete="SET NULL"
    )
    # Stable display order within the owning product (or brand library).
    sort_order: int = Field(default=0)
    storage_key: str = Field(unique=True, max_length=1024)
    content_type: str = Field(max_length=255)
    width: int | None = None
    height: int | None = None
    is_primary: bool = Field(default=False)
    quality_status: str = Field(default=QualityStatus.OK.value, max_length=32)
    quality_findings_json: dict[str, Any] = Field(
        default_factory=dict, sa_column=Column(JSON, nullable=False)
    )
    # Duplicate detection within a product; None for legacy rows.
    content_hash: str | None = Field(default=None, max_length=64)
    # Soft removal: keeps historical generation references resolvable while
    # hiding the image from active selection.
    retired_at: datetime | None = None
    created_at: datetime = Field(default_factory=utcnow)


class PhotoAnalysis(SQLModel, table=True):
    brand_id: uuid.UUID = Field(
        primary_key=True, foreign_key="brand.id", ondelete="CASCADE"
    )
    digest: str = Field(primary_key=True, max_length=64)
    model: str = Field(max_length=64)
    state: str = Field(max_length=16)
    result: dict[str, Any] | None = Field(default=None, sa_column=Column(JSON))
    started: datetime = Field(
        default_factory=utcnow,
        sa_column=Column(DateTime(timezone=True), nullable=False),
    )
