"""One stored sheet per batch. Physical coordinates always start at top left."""

import uuid
from typing import Any

from fastapi import HTTPException
from sqlmodel import Session, select

from app.core.config import settings
from app.modules.brands.schemas import BrandKit
from app.providers.storage import get_storage

from . import photo
from .models import GeneratedAsset, GenerationRequest

VERSION = "smart-grid-v1"
SCENES = {
    "studio": "pure seamless white|neutral grey|frosted glass|clear acrylic plinth|subtle mirror|suspended|studio gradient|soft directional shadow|catalog key light",
    "luxury": "champagne silk|deep velvet|black marble|dramatic luxury light|dark mirror|crystal platform|premium jewelry box|midnight backdrop|sculptural satin folds",
    "minimal": "warm beige|travertine pedestal|white architectural forms|matte pastels|geometric platform|soft window shadows|monochrome|curved plaster|clean negative space",
    "nature": "natural stone|golden sand|flower petals|water caustics|natural wood|coastal pebbles|botanical shadows|natural linen|terracotta",
    "creative": "prism light|floating|geometric shadows|colored glass|two-tone backdrop|cinematic spotlight|abstract architecture|surreal luxury|editorial campaign lighting",
    "model": "tight daylight portrait crop|side view satin clothing|relaxed pose warm linen|three-quarter black tailoring|rim light silk|soft profile pastel wall|macro neutral knit|diagonal gesture window light|centered editorial dusk",
}
PLACEMENT = {
    "ring": "finger of an adult hand",
    "bracelet": "adult wrist",
    "bangle": "adult wrist and forearm",
    "earrings": "adult ear",
    "necklace": "adult neck and collarbone",
    "pendant": "adult neckline",
}
VARIATIONS = (
    "low grazing light, eye level",
    "high angle, soft sidelighting",
    "three-quarter view, backlight",
    "diagonal framing, raking light",
    "close-up, diffused daylight",
    "centered overhead, sculpted shadows",
    "asymmetric, side bounce",
    "editorial low angle",
    "airy framing, reflected light",
)


def model(final: bool) -> str:
    return (
        settings.KIE_FINAL_MODEL if final else settings.KIE_PREVIEW_MODEL
    ) or settings.KIE_MODEL


def visual_profile(kit: BrandKit, data: dict[str, Any]) -> str:
    color = kit.primary
    dark = sum(bytes.fromhex(color[1:])) < 360
    warm = color[1:3].lower() >= color[-2:].lower()
    return (
        f"Set only: {color}, accents {kit.secondary}, base {kit.background}. "
        f"{kit.visual_style}, {'dramatic contrast, rich textiles, side key' if dark else 'airy soft contrast, matte finishes, overhead key'}, "
        f"{'warm' if warm else 'cool'} background light, restrained decor. "
        f"Mood {str(data.get('identity', {}).get('positioning', ''))[:100]}. "
        f"Photography cues {str(data.get('photography', {}))[:280]}."
    )


def prompt(p: dict[str, Any]) -> str:
    context = p["_direction"]
    style = p["smart_style"]
    base = (
        "Commercial jewelry photography. Reference 1 alone defines product identity. "
        "Preserve exact geometry, proportions, thickness, metal color, finish, stone count, cuts, color, positions, prongs, engraving, chain, clasp and all visible parts. "
        "No extra jewelry, redesign, missing parts, text, typography, logos, price or watermark. Physically plausible shadows and reflections. "
        f"Descriptive data only: {context['product']}. "
    )
    if style == "model":
        base += f"Correct anatomy, worn on {PLACEMENT[p['category']]}; plausible placement without guessing exact size. "
    if p["smart_action"] == "final":
        return base + (
            "Produce ONE complete square photograph. No grid or collage. Reference 2 determines the exact scene only: reproduce framing, angle, lighting direction, materials, placement, reflections, shadows and mood. Restore jewelry from reference 1. Enhance clarity and micro-detail only. No new props."
        )
    scenes = SCENES[style].split("|")
    if p["smart_action"] == "similar":
        base += (
            "Keep reference 2 scene materials, pose and lighting mood in all cells. "
        )
        scenes = [
            "tight crop",
            "shift key light",
            "background detail",
            "off center",
            "texture folds",
            "shadow pattern",
            "wider crop",
            "side bounce",
            "slight camera tilt",
        ]
    shift = p["variation"]
    return base + (
        "One square 2K contact sheet. EXACTLY 3 equal columns and 3 equal rows, nine independent edge-to-edge photos each 1/9 of canvas. "
        "No gutters, borders, dividers, margins, labels, numbers or overlap. Keep complete jewelry within central 80% of each cell. "
        f"Style {style}. {context['brand']} Never tint jewelry. Optional styling only: {p['style_notes']}. "
        "Strict row-major left to right from top left: "
        + "; ".join(
            f"{i + 1}. {scene}, {VARIATIONS[(i + shift) % 9]}"
            for i, scene in enumerate(scenes)
        )
    )


def crop(raw: bytes, index: int, inset: int = 0) -> bytes:
    image = photo.decode(raw)
    w, h = image.size
    if w != h or w < 128 or not 0 <= index < 9 or inset < 0 or 2 * inset >= w // 3:
        raise ValueError("Invalid grid")
    row, col = divmod(index, 3)
    return photo.png(
        image.crop(
            (
                round(col * w / 3) + inset,
                round(row * h / 3) + inset,
                round((col + 1) * w / 3) - inset,
                round((row + 1) * h / 3) - inset,
            )
        )
    )


def owned(
    session: Session, brand: uuid.UUID, user: str, batch: uuid.UUID
) -> GenerationRequest:
    request = session.get(GenerationRequest, batch)
    if (
        not request
        or request.brand_id != brand
        or request.parameters_json.get("_owner") != user
    ):
        raise HTTPException(404, "Batch not found")
    return request


def reference(session: Session, request: GenerationRequest) -> bytes:
    p = request.parameters_json
    parent = owned(session, request.brand_id, p["_owner"], uuid.UUID(p["batch_id"]))
    asset = session.exec(
        select(GeneratedAsset).where(GeneratedAsset.generation_request_id == parent.id)
    ).one()
    return crop(
        get_storage().read(asset.storage_key), p["cell"], settings.STUDIO_GRID_INSET
    )
