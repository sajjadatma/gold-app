import re
import uuid
from datetime import datetime
from decimal import Decimal
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlmodel import SQLModel

from app.modules.generations.styles import Scene
from app.modules.products.models import ProductCategory
from app.modules.products.normalization import (
    clean_optional_text,
    parse_weight_grams,
    to_latin_digits,
)

_PRICE_PATTERN = r"\d{1,12}(\.\d{1,2})?"


def _clean_price_amount(value: str | None) -> str | None:
    """Accept Persian or Latin digits, at most two decimals."""
    if value is None:
        return None
    amount = to_latin_digits(value).strip()
    if not amount:
        return None
    if not re.fullmatch(_PRICE_PATTERN, amount):
        raise ValueError("Use digits with at most two decimals")
    return amount


def _clean_price_currency(value: str | None) -> str | None:
    if value is None:
        return None
    currency = value.strip().upper()
    if not currency:
        return None
    if not re.fullmatch(r"[A-Z]{3,8}", currency):
        raise ValueError("Use a currency code such as IRT or USD")
    return currency


class ProductCreate(SQLModel):
    name: str = Field(min_length=1, max_length=255)
    category: ProductCategory
    sku: str | None = Field(default=None, max_length=128)
    metal_type: str | None = Field(default=None, max_length=128)
    metal_color: str | None = Field(default=None, max_length=128)
    stone_type: str | None = Field(default=None, max_length=128)
    description: str | None = Field(default=None, max_length=2000)
    integrity_notes: str | None = Field(default=None, max_length=2000)
    price_amount: str | None = Field(default=None, max_length=32)
    price_currency: str | None = Field(default=None, max_length=8)
    weight_grams: str | None = Field(default=None, max_length=16)
    manufacturing_fee_type: Literal["percentage", "fixed", "per_gram"] | None = None
    manufacturing_fee_amount: Decimal | None = Field(
        default=None, ge=0, max_digits=14, decimal_places=2
    )
    tax_type: Literal["percentage", "fixed"] | None = None
    tax_amount: Decimal | None = Field(
        default=None, ge=0, max_digits=14, decimal_places=2
    )
    metal_purity: str | None = Field(default=None, max_length=32)
    size: str | None = Field(default=None, max_length=64)
    # Client-generated identity for retry-safe registration (optional).
    creation_request_id: uuid.UUID | None = None

    @field_validator("manufacturing_fee_amount", "tax_amount", mode="before")
    @classmethod
    def normalize_financial_amount(cls, value):
        if isinstance(value, str):
            value = (
                to_latin_digits(value)
                .strip()
                .replace("٫", ".")
                .replace("٬", "")
                .replace(",", "")
            )
            return value or None
        return value

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        name = value.strip()
        if not name:
            raise ValueError("Product name is required")
        return name

    @field_validator(
        "sku", "metal_type", "metal_color", "stone_type", "size", "metal_purity"
    )
    @classmethod
    def clean_short_text(cls, value: str | None) -> str | None:
        return clean_optional_text(value)

    @field_validator("description", "integrity_notes")
    @classmethod
    def clean_long_text(cls, value: str | None) -> str | None:
        return clean_optional_text(value)

    @field_validator("price_amount")
    @classmethod
    def validate_price_amount(cls, value: str | None) -> str | None:
        return _clean_price_amount(value)

    @field_validator("price_currency")
    @classmethod
    def validate_price_currency(cls, value: str | None) -> str | None:
        return _clean_price_currency(value)

    @field_validator("weight_grams")
    @classmethod
    def validate_weight_grams(cls, value: str | None) -> str | None:
        return parse_weight_grams(value)


class ProductUpdate(SQLModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    category: ProductCategory | None = None
    sku: str | None = Field(default=None, max_length=128)
    metal_type: str | None = Field(default=None, max_length=128)
    metal_color: str | None = Field(default=None, max_length=128)
    stone_type: str | None = Field(default=None, max_length=128)
    description: str | None = Field(default=None, max_length=2000)
    integrity_notes: str | None = Field(default=None, max_length=2000)
    price_amount: str | None = Field(default=None, max_length=32)
    price_currency: str | None = Field(default=None, max_length=8)
    weight_grams: str | None = Field(default=None, max_length=16)
    manufacturing_fee_type: Literal["percentage", "fixed", "per_gram"] | None = None
    manufacturing_fee_amount: Decimal | None = Field(
        default=None, ge=0, max_digits=14, decimal_places=2
    )
    tax_type: Literal["percentage", "fixed"] | None = None
    tax_amount: Decimal | None = Field(
        default=None, ge=0, max_digits=14, decimal_places=2
    )
    metal_purity: str | None = Field(default=None, max_length=32)
    size: str | None = Field(default=None, max_length=64)

    @field_validator("manufacturing_fee_amount", "tax_amount", mode="before")
    @classmethod
    def normalize_financial_amount(cls, value):
        if isinstance(value, str):
            value = (
                to_latin_digits(value)
                .strip()
                .replace("٫", ".")
                .replace("٬", "")
                .replace(",", "")
            )
            return value or None
        return value

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        name = value.strip()
        if not name:
            raise ValueError("Product name is required")
        return name

    @field_validator(
        "sku", "metal_type", "metal_color", "stone_type", "size", "metal_purity"
    )
    @classmethod
    def clean_short_text(cls, value: str | None) -> str | None:
        return clean_optional_text(value)

    @field_validator("description", "integrity_notes")
    @classmethod
    def clean_long_text(cls, value: str | None) -> str | None:
        return clean_optional_text(value)

    @field_validator("price_amount")
    @classmethod
    def validate_price_amount(cls, value: str | None) -> str | None:
        return _clean_price_amount(value)

    @field_validator("price_currency")
    @classmethod
    def validate_price_currency(cls, value: str | None) -> str | None:
        return _clean_price_currency(value)

    @field_validator("weight_grams")
    @classmethod
    def validate_weight_grams(cls, value: str | None) -> str | None:
        return parse_weight_grams(value)


class JewelryAssessment(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    category: Literal[
        "ring", "necklace", "bracelet", "earrings", "set", "pendant", "other", "unknown"
    ]
    focus: int = Field(ge=0, le=100)
    lighting: int = Field(ge=0, le=100)
    framing: int = Field(ge=0, le=100)
    detail: int = Field(ge=0, le=100)
    advice: str = Field(min_length=1, max_length=250, pattern=r"[آ-ی]")
    styles: list[Scene] = Field(min_length=1, max_length=3)


class PhotoCheck(SQLModel):
    readiness: int
    analysis_status: Literal[
        "available", "disabled", "processing", "completed", "uncertain"
    ]
    assessment: JewelryAssessment | None = None
    score: int | None = None
    width: int
    height: int
    warnings: list[str]
    isolated: bool


class ProductImagePublic(SQLModel):
    id: uuid.UUID
    content_type: str
    width: int | None
    height: int | None
    is_primary: bool
    quality_status: str
    quality_findings_json: dict[str, Any]
    retired: bool
    created_at: datetime


class ProductPublic(SQLModel):
    id: uuid.UUID
    brand_id: uuid.UUID
    name: str
    sku: str | None
    category: str
    metal_type: str | None
    metal_color: str | None
    stone_type: str | None
    description: str | None
    integrity_notes: str | None
    price_amount: str | None
    price_currency: str | None
    weight_grams: str | None
    manufacturing_fee_type: Literal["percentage", "fixed", "per_gram"] | None = None
    manufacturing_fee_amount: Decimal | None = Field(
        default=None, ge=0, max_digits=14, decimal_places=2
    )
    tax_type: Literal["percentage", "fixed"] | None = None
    tax_amount: Decimal | None = Field(
        default=None, ge=0, max_digits=14, decimal_places=2
    )
    metal_purity: str | None
    size: str | None
    status: str
    deleted_at: datetime | None = None
    images: list[ProductImagePublic]
    created_at: datetime
    updated_at: datetime


class ProductsPublic(SQLModel):
    data: list[ProductPublic]
    count: int


class CatalogImageRef(SQLModel):
    id: uuid.UUID
    width: int | None
    height: int | None


class ProductCatalogItem(SQLModel):
    id: uuid.UUID
    name: str
    sku: str | None
    category: str
    price_amount: str | None
    price_currency: str | None
    weight_grams: str | None
    status: str
    deleted_at: datetime | None = None
    readiness: str
    image_count: int
    generated_count: int
    primary_image: CatalogImageRef | None
    created_at: datetime
    updated_at: datetime


class ProductCatalog(SQLModel):
    data: list[ProductCatalogItem]
    count: int
    page: int
    page_size: int
