import uuid
from datetime import UTC, datetime
from enum import StrEnum

from sqlalchemy import JSON, Column
from sqlmodel import Field, SQLModel, UniqueConstraint


def utcnow() -> datetime:
    return datetime.now(UTC)


class BrandStatus(StrEnum):
    ACTIVE = "active"
    ARCHIVED = "archived"


class MemberRole(StrEnum):
    OWNER = "owner"
    CONTENT_MANAGER = "content_manager"


class Brand(SQLModel, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    name: str = Field(max_length=255)
    slug: str = Field(unique=True, index=True, max_length=255)
    status: str = Field(default=BrandStatus.ACTIVE.value, max_length=32)
    # Language of AI-generated content for this brand. Independent from any
    # viewer's UI language. Storage-only string; API schemas validate values.
    studio_default: str | None = Field(default=None, max_length=32)
    content_language: str = Field(default="fa", max_length=16)
    created_at: datetime = Field(default_factory=utcnow)
    updated_at: datetime = Field(default_factory=utcnow)


class Membership(SQLModel, table=True):
    __table_args__ = (
        UniqueConstraint("user_id", "brand_id", name="uq_membership_user_brand"),
    )

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    user_id: uuid.UUID = Field(foreign_key="user.id", index=True, ondelete="CASCADE")
    brand_id: uuid.UUID = Field(foreign_key="brand.id", index=True, ondelete="CASCADE")
    inbox: dict | None = Field(default=None, sa_column=Column(JSON))
    studio_favorites: list[str] | None = Field(default=None, sa_column=Column(JSON))
    role: str = Field(default=MemberRole.CONTENT_MANAGER.value, max_length=32)
    created_at: datetime = Field(default_factory=utcnow)
    updated_at: datetime = Field(default_factory=utcnow)
