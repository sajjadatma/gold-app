import uuid
from datetime import UTC, datetime
from typing import Literal

from pydantic import EmailStr
from sqlmodel import Field, Relationship, SQLModel


def get_datetime_utc() -> datetime:
    return datetime.now(UTC)


# Shared properties
class UserBase(SQLModel):
    email: EmailStr = Field(unique=True, index=True, max_length=255)
    is_active: bool = True
    is_superuser: bool = False
    full_name: str | None = Field(default=None, max_length=255)
    # Per-user locale profile. Storage-only strings; API schemas validate the
    # allowed values so the database never arbitrates locale rules.
    language: str = Field(default="fa", max_length=16)
    calendar: str = Field(default="jalali", max_length=16)
    digits: str = Field(default="persian", max_length=16)


# Properties to receive via API on creation
class UserCreate(UserBase):
    password: str = Field(min_length=8, max_length=128)


class UserRegister(SQLModel):
    email: EmailStr = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)
    full_name: str | None = Field(default=None, max_length=255)


class SignupEmailRequest(SQLModel):
    email: EmailStr = Field(max_length=255)


class InviteRequest(SQLModel):
    email: EmailStr = Field(max_length=255)


class SignupRequest(SQLModel):
    token: str = Field(min_length=1, max_length=128)
    password: str = Field(min_length=8, max_length=128)
    full_name: str | None = Field(default=None, max_length=255)


class EmailChangeRequest(SQLModel):
    new_email: EmailStr = Field(max_length=255)
    current_password: str = Field(min_length=8, max_length=128)


class EmailConfirmRequest(SQLModel):
    token: str = Field(min_length=1, max_length=128)


# Properties to receive via API on update, all are optional
class UserUpdate(SQLModel):
    email: EmailStr | None = Field(default=None, max_length=255)
    is_active: bool | None = None
    is_superuser: bool | None = None
    full_name: str | None = Field(default=None, max_length=255)
    password: str | None = Field(default=None, min_length=8, max_length=128)
    language: Literal["fa", "en"] | None = None
    calendar: Literal["jalali", "gregorian"] | None = None
    digits: Literal["persian", "latin"] | None = None


class UserUpdateMe(SQLModel):
    full_name: str | None = Field(default=None, max_length=255)
    language: Literal["fa", "en"] | None = None
    calendar: Literal["jalali", "gregorian"] | None = None
    digits: Literal["persian", "latin"] | None = None


class UpdatePassword(SQLModel):
    current_password: str = Field(min_length=8, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


# Database model, database table inferred from class name
class User(UserBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    hashed_password: str
    created_at: datetime | None = Field(default_factory=get_datetime_utc)
    items: list[Item] = Relationship(back_populates="owner", cascade_delete=True)


# Properties to return via API, id is always required
class UserPublic(UserBase):
    id: uuid.UUID
    created_at: datetime | None = None


class UsersPublic(SQLModel):
    data: list[UserPublic]
    count: int


# Shared properties
class ItemBase(SQLModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=255)


# Properties to receive on item creation
class ItemCreate(ItemBase):
    pass


# Properties to receive on item update
class ItemUpdate(SQLModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=255)


# Database model, database table inferred from class name
class Item(ItemBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    created_at: datetime | None = Field(default_factory=get_datetime_utc)
    owner_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE"
    )
    owner: User | None = Relationship(back_populates="items")


# Properties to return via API, id is always required
class ItemPublic(ItemBase):
    id: uuid.UUID
    owner_id: uuid.UUID
    created_at: datetime | None = None


class ItemsPublic(SQLModel):
    data: list[ItemPublic]
    count: int


# Generic message
class Message(SQLModel):
    message: str


# Server-side browser session. The cookie carries only the raw random token;
# the database stores its digest, so a database leak cannot hijack sessions.
class UserSession(SQLModel, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    token_digest: str = Field(unique=True, index=True)
    csrf_token: str = Field(max_length=64)
    user_id: uuid.UUID = Field(foreign_key="user.id", index=True)
    created_at: datetime | None = Field(default_factory=get_datetime_utc)
    last_seen_at: datetime | None = Field(default_factory=get_datetime_utc)
    expires_at: datetime


class EmailChallenge(SQLModel, table=True):
    # Single-use email tokens (signup/invite/reset/email change). Only the
    # digest is stored; tokens live at most long enough for one inbox visit.
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    purpose: str = Field(max_length=32, index=True)
    email: str = Field(max_length=255, index=True)
    user_id: uuid.UUID | None = Field(default=None, foreign_key="user.id", index=True)
    token_digest: str = Field(unique=True, index=True)
    created_at: datetime | None = Field(default_factory=get_datetime_utc)
    expires_at: datetime
    consumed_at: datetime | None = None


# Legacy JWT bearer payload; removed once no code imports it.
class Token(SQLModel):
    access_token: str
    token_type: str = "bearer"


# Contents of JWT token
class TokenPayload(SQLModel):
    sub: str | None = None


class NewPassword(SQLModel):
    token: str
    new_password: str = Field(min_length=8, max_length=128)


# Module models are imported so Alembic and SQLModel see their metadata.
from app.modules.brand_import.models import (  # noqa: E402, F401
    BrandAsset,
    BrandImport,
    BrandProfile,
)
from app.modules.brand_models.models import (  # noqa: E402, F401
    BrandModel,
    BrandModelReference,
    ConsentRecord,
)
from app.modules.brands.models import Brand, Membership  # noqa: E402, F401
from app.modules.content.models import ContentDraft  # noqa: E402, F401
from app.modules.generations.models import (  # noqa: E402, F401
    GeneratedAsset,
    GenerationRequest,
)
from app.modules.products.models import Product, ProductImage  # noqa: E402, F401
from app.modules.publishing.models import (  # noqa: E402, F401
    PublishJob,
    SocialConnection,
)
from app.modules.zarnegar.models import PlannerEntry  # noqa: E402, F401
