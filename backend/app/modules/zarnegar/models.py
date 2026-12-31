import uuid
from datetime import date, datetime, time
from typing import Literal

from pydantic import field_validator
from sqlalchemy import Column, DateTime, String
from sqlmodel import Field, Index, SQLModel


class PlannerFields(SQLModel):
    title: str = Field(min_length=1, max_length=160)
    day: date
    planned_time: time | None = None
    kind: Literal["post", "story"] = "post"
    draft_id: uuid.UUID | None = None
    product_id: uuid.UUID | None = None
    source_image_id: uuid.UUID | None = None
    asset_id: uuid.UUID | None = None

    @field_validator("title", mode="before")
    @classmethod
    def strip_title(cls, value: str) -> str:
        return value.strip() if isinstance(value, str) else value

    @field_validator("planned_time")
    @classmethod
    def local_time(cls, value: time | None) -> time | None:
        if value is not None and value.tzinfo is not None:
            raise ValueError("Use Tehran wall time without an offset")
        return value


class PlannerEntry(PlannerFields, table=True):
    __table_args__ = (Index("ix_plannerentry_brand_day", "brand_id", "day"),)
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    brand_id: uuid.UUID = Field(foreign_key="brand.id", ondelete="CASCADE")
    kind: Literal["post", "story"] = Field(
        default="post", max_length=8, sa_type=String(8)
    )
    draft_id: uuid.UUID | None = Field(
        default=None, foreign_key="contentdraft.id", ondelete="SET NULL"
    )
    product_id: uuid.UUID | None = Field(
        default=None, foreign_key="product.id", ondelete="SET NULL"
    )
    source_image_id: uuid.UUID | None = Field(
        default=None, foreign_key="productimage.id", ondelete="SET NULL"
    )
    asset_id: uuid.UUID | None = Field(
        default=None, foreign_key="generatedasset.id", ondelete="SET NULL"
    )
    generation_id: uuid.UUID | None = Field(
        default=None, foreign_key="generationrequest.id", ondelete="SET NULL"
    )
    selected_cell: int | None = None
    published_at: datetime | None = Field(
        default=None, sa_column=Column(DateTime(timezone=True))
    )
    version: int = 1


class PlannerUpdate(PlannerFields):
    resume_generation_id: uuid.UUID | None = None
    selected_cell: int | None = Field(default=None, ge=0, le=8)
    published: bool | None = None
    version: int = Field(ge=1)


class PlannerPublic(PlannerFields):
    id: uuid.UUID
    version: int
    draft_status: str | None
    generation_id: uuid.UUID | None
    selected_cell: int | None
    published_at: datetime | None
    thumbnail_id: uuid.UUID | None
    original_id: uuid.UUID | None
    integrity: str | None
    generation_status: str | None
    overdue: bool
    ready: bool


class PlannerSuggestion(SQLModel):
    title: str = Field(min_length=1, max_length=160)
    day: date
    kind: Literal["post", "story"] = "post"


class CreditActivity(SQLModel):
    generation_id: uuid.UUID
    recorded_at: str
    units: int


class CreditSummary(SQLModel):
    starting_units: int
    used_units: int
    available_units: int
    activity: list[CreditActivity]


class Backlog(SQLModel):
    count: int
    entries: list[PlannerPublic]
