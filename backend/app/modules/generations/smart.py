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

VERSION = "smart-grid-v2"
SCENES = {
    "studio": "pure seamless white|neutral grey|frosted glass|clear acrylic plinth|subtle mirror|suspended|studio gradient|soft directional shadow|catalog key light",
    "luxury": "champagne silk|deep velvet|black marble|dramatic luxury light|dark mirror|crystal platform|premium jewelry box|midnight backdrop|sculptural satin folds",
    "minimal": "warm beige|travertine pedestal|white architectural forms|matte pastels|geometric platform|soft window shadows|monochrome|curved plaster|clean negative space",
    "nature": "natural stone|golden sand|flower petals|water caustics|natural wood|coastal pebbles|botanical shadows|natural linen|terracotta",
    "creative": "prism light|floating|geometric shadows|colored glass|two-tone backdrop|cinematic spotlight|abstract architecture|surreal luxury|editorial campaign lighting",
    "model": "front view in daylight|side view in soft light|relaxed pose, warm tones|three-quarter view, dark outfit|rim-lit silhouette with front fill|soft profile against pastel wall|skin-detail close-up|diagonal pose in window light|centered editorial dusk",
}
PLACEMENT = {
    "ring": "ring worn around one finger of a visible adult hand",
    "bracelet": "bracelet worn around a visible adult wrist",
    "bangle": "bangle worn around a visible adult wrist with forearm in view",
    "earrings": "earring worn through a visible adult earlobe",
    "necklace": "necklace worn around a visible adult neck above the collarbones",
    "pendant": "pendant worn at a visible adult neckline",
}
HAND_POSES = (
    "back of hand facing camera",
    "fingers gently bent",
    "open relaxed hand",
    "hand adjusting a cuff",
    "hand near cheek",
    "fingers lightly spread",
    "knuckles in focus",
    "wrist turned inward",
    "hand brushing hair back",
)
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
    placement = PLACEMENT[p["category"]] if style == "model" else None
    if placement:
        base += (
            f"Mandatory on-body photography: {placement}. Show real skin, natural anatomy and contact. "
            "Never show loose, held, floating, mannequin or product-only jewelry. "
            "Fabric and surfaces are background only. Ignore conflicting styling or placement in references. "
        )
        if p["category"] == "ring":
            base += "Show finger skin on BOTH sides of the band. The finger passes through the ring and hides its rear arc. "
        if p["smart_action"] == "final":
            return base + (
                "One square photograph, no collage. Match reference 2 lighting, colors, angle and mood. "
                f"If the wearer is missing, correct the pose: {placement}. Keep visible details faithful to reference 1."
            )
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
    if placement:
        base += "All 9 of 9 cells must show the wearer, including close-ups. No exceptions. "
        if p["smart_action"] == "similar":
            scenes = [
                "closer framing",
                "soft side light",
                "slight pose change",
                "off-center framing",
                "gentle rotation",
                "soft shadow",
                "wider framing",
                "side bounce",
                "slight camera tilt",
            ]
        if p["category"] == "ring" and p["smart_action"] != "similar":
            scenes = [
                f"{HAND_POSES[(i + shift) % 9]}, {scene}"
                for i, scene in enumerate(scenes)
            ]
        scenes = [f"{placement}, {scene}" for scene in scenes]

    return base + (
        "One square 2K contact sheet. EXACTLY 3 equal columns and 3 equal rows, nine independent edge-to-edge photos each 1/9 of canvas. "
        "No gutters, borders, dividers, margins, labels, numbers or overlap. "
        + (
            "Center the worn piece in each cell. Natural occlusion by the wearer is required. "
            if placement
            else "Keep complete jewelry within central 80% of each cell. "
        )
        + f"Style {style}. {context['brand']} Never tint jewelry. Optional styling only: {p['style_notes']}. "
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
