import re
import uuid
from datetime import datetime
from typing import Any

from pydantic import Field, field_validator
from sqlmodel import SQLModel

from app.modules.products.models import ProductCategory


class ProductCreate(SQLModel):
    name: str = Field(max_length=255)
    category: ProductCategory
    sku: str | None = None
    metal_type: str | None = None
    metal_color: str | None = None
    stone_type: str | None = None
    description: str | None = None
    integrity_notes: str | None = None
    price_amount: str | None = None
    price_currency: str | None = None

    @field_validator("price_amount")
    @classmethod
    def validate_price_amount(cls, value: str | None) -> str | None:
        if value is None:
            return None
        amount = value.strip()
        if not amount:
            return None
        if not re.fullmatch(r"\d{1,12}(\.\d{1,2})?", amount):
            raise ValueError("Use digits with at most two decimals")
        return amount

    @field_validator("price_currency")
    @classmethod
    def validate_price_currency(cls, value: str | None) -> str | None:
        if value is None:
            return None
        currency = value.strip().upper()
        if not currency:
            return None
        if not re.fullmatch(r"[A-Z]{3,8}", currency):
            raise ValueError("Use a currency code such as IRT or USD")
        return currency


class ProductUpdate(SQLModel):
    name: str | None = None
    category: ProductCategory | None = None
    sku: str | None = None
    metal_type: str | None = None
    metal_color: str | None = None
    stone_type: str | None = None
    description: str | None = None
    integrity_notes: str | None = None
    price_amount: str | None = None
    price_currency: str | None = None

    @field_validator("price_amount")
    @classmethod
    def validate_price_amount(cls, value: str | None) -> str | None:
        if value is None:
            return None
        amount = value.strip()
        if not amount:
            return None
        if not re.fullmatch(r"\d{1,12}(\.\d{1,2})?", amount):
            raise ValueError("Use digits with at most two decimals")
        return amount

    @field_validator("price_currency")
    @classmethod
    def validate_price_currency(cls, value: str | None) -> str | None:
        if value is None:
            return None
        currency = value.strip().upper()
        if not currency:
            return None
        if not re.fullmatch(r"[A-Z]{3,8}", currency):
            raise ValueError("Use a currency code such as IRT or USD")
        return currency


class ProductImagePublic(SQLModel):
    id: uuid.UUID
    content_type: str
    width: int | None
    height: int | None
    is_primary: bool
    quality_status: str
    quality_findings_json: dict[str, Any]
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
    status: str
    images: list[ProductImagePublic]
    created_at: datetime
    updated_at: datetime


class ProductsPublic(SQLModel):
    data: list[ProductPublic]
    count: int
