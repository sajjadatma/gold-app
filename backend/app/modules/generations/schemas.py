import uuid
from datetime import datetime
from typing import Annotated, Any, Literal

from pydantic import Field
from sqlmodel import SQLModel

from .styles import Scene


class StudioPreferences(SQLModel):
    favorites: list[Scene]
    default_scene: Scene | None
    owner: bool


class StudioChange(SQLModel):
    scene: Scene
    action: Literal["favorite", "unfavorite", "default", "clear"]


Adjustment = Annotated[int, Field(strict=True, ge=-50, le=50)]
Position = Annotated[int, Field(strict=True, ge=0, le=100)]


class PhotoAdjustments(SQLModel):
    brightness: Adjustment = 0
    contrast: Adjustment = 0
    warmth: Adjustment = 0
    saturation: Adjustment = 0
    sharpness: Position = 0
    zoom: Annotated[int, Field(strict=True, ge=100, le=200)] = 100
    x: Position = 50
    y: Position = 50
    ratio: Literal["1:1", "4:5", "9:16", "16:9"]


class SmartInput(SQLModel):
    output_width: int | None = Field(default=None, ge=320, le=2048, strict=True)
    output_height: int | None = Field(default=None, ge=320, le=2048, strict=True)
    edit_from: uuid.UUID | None = None
    adjustments: PhotoAdjustments | None = None
    new_version: bool = False
    action: Literal["start", "more", "similar", "final", "edit"]
    style: (
        Literal[
            "studio",
            "luxury",
            "minimal",
            "nature",
            "creative",
            "model",
            "editorial",
            "velvet",
            "flatlay",
        ]
        | None
    ) = None
    category: (
        Literal["ring", "bracelet", "bangle", "necklace", "earrings", "pendant"] | None
    ) = None
    batch_id: uuid.UUID | None = None
    cell: Annotated[int, Field(strict=True, ge=0, le=8)] | None = None


class GenerationCreate(SQLModel):
    planner_id: uuid.UUID | None = None
    planner_version: int | None = None
    smart: SmartInput | None = None
    scene: Scene | None = None
    preview_count: int = 1
    sheet: bool = False
    concept_id: uuid.UUID | None = None
    resolution: Literal["1K", "2K", "4K"] = "1K"
    quoted_units: int | None = None
    # Optional: Quick Studio generates from a standalone upload with no
    # product. Product flows pass product_id and get the full validation.
    product_id: uuid.UUID | None = None
    mode: Literal["studio", "on_model", "campaign", "edit"] = "studio"
    aspect_ratio: Literal["1:1", "4:5", "9:16", "16:9"] = "4:5"
    brand_model_id: uuid.UUID | None = None
    source_image_id: uuid.UUID | None = None
    # Omit to use active product photos automatically. [] selects only the primary.
    additional_image_ids: Annotated[list[uuid.UUID], Field(max_length=4)] | None = None
    # Edit mode: the brand-owned image to restyle (a product image, a
    # standalone image, or a previously generated asset) and the instruction.
    source_asset_id: uuid.UUID | None = None
    edit_instruction: str | None = None
    style_notes: str = ""
    # Client-generated identity; resubmitting it returns the original request.
    client_request_id: uuid.UUID | None = None


class GeneratedAssetPublic(SQLModel):
    id: uuid.UUID
    content_type: str
    width: int | None
    height: int | None
    integrity_status: str
    integrity_findings_json: dict[str, Any]
    created_at: datetime
    # Current product association, independent of the generation context.
    product_id: uuid.UUID | None = None


class GenerationPublic(SQLModel):
    id: uuid.UUID
    brand_id: uuid.UUID
    product_id: uuid.UUID | None
    brand_profile_id: uuid.UUID | None
    brand_model_id: uuid.UUID | None
    mode: str
    aspect_ratio: str
    status: str
    provider: str
    model: str | None
    prompt_version: str
    parameters_json: dict[str, Any]
    error_message: str | None
    created_at: datetime
    updated_at: datetime
    assets: list[GeneratedAssetPublic] = []


class GenerationDetail(GenerationPublic):
    assets: list[GeneratedAssetPublic]


class GenerationsPublic(SQLModel):
    data: list[GenerationPublic]
    count: int
