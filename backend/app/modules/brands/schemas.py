import uuid
from datetime import datetime
from typing import Annotated, Literal

from pydantic import EmailStr, Field
from sqlmodel import SQLModel

from app.modules.brands.models import MemberRole

Color = Annotated[str, Field(pattern=r"^#[0-9a-fA-F]{6}$")]
VisualStyle = Literal["luxury", "minimal", "classic", "modern", "natural", "dramatic"]


class BrandKit(SQLModel):
    primary: Color = "#40332A"
    secondary: Color = "#B18B51"
    background: Color = "#FAF6EF"
    persian_font: Literal["Arad", "Vazirmatn"] = "Arad"
    english_font: Literal["Fraunces Variable", "Manrope Variable"] = "Fraunces Variable"
    visual_style: VisualStyle = "minimal"
    logo_id: uuid.UUID | None = None


class KitInput(BrandKit):
    logo: str | None = Field(default=None, max_length=2800000)


class BrandCreate(SQLModel):
    kit: KitInput | None = None
    name: str = Field(max_length=255)
    content_language: Literal["fa", "en"] = "fa"


class BrandUpdate(SQLModel):
    name: str | None = Field(default=None, max_length=255)
    kit: KitInput | None = None
    content_language: Literal["fa", "en"] | None = None


class BrandPublic(SQLModel):
    id: uuid.UUID
    name: str
    slug: str
    status: str
    content_language: str
    role: MemberRole
    created_at: datetime
    updated_at: datetime


class BrandsPublic(SQLModel):
    data: list[BrandPublic]
    count: int


class MemberPublic(SQLModel):
    id: uuid.UUID
    user_id: uuid.UUID
    email: EmailStr
    full_name: str | None
    role: MemberRole
    created_at: datetime


class MembersPublic(SQLModel):
    data: list[MemberPublic]
    count: int


class MemberCreate(SQLModel):
    email: EmailStr
    role: MemberRole = MemberRole.CONTENT_MANAGER


class MemberUpdate(SQLModel):
    role: MemberRole
