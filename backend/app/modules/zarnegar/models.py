import uuid
from datetime import date, time
from typing import Literal

from pydantic import field_validator
from sqlalchemy import String
from sqlmodel import Field, Index, SQLModel


class PlannerFields(SQLModel):
    title: str = Field(min_length=1, max_length=160)
    day: date
    planned_time: time | None = None
    kind: Literal["post", "story"] = "post"
    draft_id: uuid.UUID | None = None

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
    kind: Literal["post", "story"] = Field(default="post", max_length=8, sa_type=String(8))
    draft_id: uuid.UUID | None = Field(
        default=None, foreign_key="contentdraft.id", ondelete="SET NULL"
    )
    version: int = 1


class PlannerUpdate(PlannerFields):
    version: int = Field(ge=1)


class PlannerPublic(PlannerFields):
    id: uuid.UUID
    version: int
    draft_status: str | None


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
