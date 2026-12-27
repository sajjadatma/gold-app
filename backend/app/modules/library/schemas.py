import uuid
from datetime import datetime
from typing import Literal

from pydantic import model_validator
from sqlmodel import SQLModel


class LibraryAssetPublic(SQLModel):
    """One creative asset in the brand library: original or generated."""

    kind: Literal["original", "generated"]
    id: uuid.UUID
    product_id: uuid.UUID | None
    content_type: str
    width: int | None
    height: int | None
    created_at: datetime
    # Generated assets only.
    generation_request_id: uuid.UUID | None = None
    integrity_status: str | None = None
    # Originals only.
    is_primary: bool | None = None
    retired: bool = False


class LibraryAssetsPublic(SQLModel):
    data: list[LibraryAssetPublic]
    count: int


class AttachRequest(SQLModel):
    original_image_ids: list[uuid.UUID] = []
    generated_asset_ids: list[uuid.UUID] = []

    @model_validator(mode="after")
    def require_something(self) -> AttachRequest:
        if not self.original_image_ids and not self.generated_asset_ids:
            raise ValueError("Select at least one image to attach")
        return self


class AttachResult(SQLModel):
    attached_originals: int
    attached_generated: int
    # Identical copies that already exist on the product: no duplicate rows.
    skipped_originals: int
    product_id: uuid.UUID
