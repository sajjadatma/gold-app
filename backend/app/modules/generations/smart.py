"""One stored sheet per batch. Physical coordinates always start at top left."""

import json
import random
import uuid
from typing import Any

from fastapi import HTTPException
from PIL import Image
from sqlmodel import Session, select

from app.core.config import settings
from app.providers.kie import SEEDREAM
from app.providers.storage import get_storage

from . import photo
from .models import GeneratedAsset, GenerationRequest

VERSION = "smart-grid-v12"
PRODUCT_LOCK_PROMPT = (
    "PRODUCT LOCK — highest priority. Use reference 1 as physical ground truth. "
    "Preserve the physical construction of reference 1 in EVERY shot, including the final. For unworn shots preserve its exact layout. "
    "A straight chain must stay straight when unworn. Never stretch, reorder or reshape parts. Only when worn, allow natural articulation at existing joints. "
    "Trace each link in order, matching its material, shape, orientation and neighbors from clasp to endpoint. "
    "Fit the box, support, wearer and crop to the unchanged piece. Discard any conflicting scene, pose, style or palette. "
    "Keep the actual piece exactly unchanged. Preserve silhouette, scale ratios, thickness, "
    "profile, openings, irregularities, link pattern, clasps and every attachment. Keep metal color (including "
    "each distinct alloy), polish, brushing, patina, surface marks, engraving and hallmarks. "
    "Match stone count, cut, facets, hue, size, spacing, orientation, setting and every prong. "
    "Keep plain metal bare. Do not redraw, mirror, beautify, smooth, repair, add, remove or "
    "substitute any detail. Change only the background, surroundings, framing, lighting and wearer pose. "
    "Keep a neutral light on the piece, without color spill, clipped highlights or blur. "
    "If notes, brand colors, example images or poses conflict, change the scene. "
    "Use only angles supported by the originals. Never guess obscured details. "
    "Check every visible feature against the originals in each frame before output."
)
SCENES = {
    "editorial": "magazine edge|linen journal|fashion print|gallery catalogue|folded newspaper|photo proof|paper collage|art book|open sketchbook",
    "velvet": "velvet jewelry tray|suede box|padded velvet cushion|silk lined case|velour folds|luxury gift box|satin pouch|brushed felt|soft suede roll",
    "flatlay": "overhead linen|top down travertine|overhead paper|flat lay on silk|birds eye marble|top view matte ceramic|overhead museum board|flat lay on plaster|top down polished wood",
    "studio": "pure seamless white|neutral grey|frosted glass|clear acrylic sheet|subtle mirror|suspended|studio gradient|soft directional shadow|catalog key light",
    "luxury": "champagne silk|deep velvet|black marble|dramatic luxury light|dark mirror|faceted crystal surface|premium jewelry box|midnight backdrop|sculptural satin folds",
    "minimal": "warm beige|fine travertine grain|white paper relief|matte pastels|geometric light bands|soft window shadows|monochrome|curved plaster|clean negative space",
    "nature": "natural stone|golden sand|flower petals|water caustics|natural wood|coastal pebbles|botanical shadows|natural linen|terracotta",
    "creative": "prism light|floating|geometric shadows|colored glass|two-tone backdrop|cinematic spotlight|folded paper shadows|iridescent reflections|editorial campaign lighting",
    "model": "white gallery, tailored blazer|tropical greenhouse, linen shirt|city rooftop, leather jacket|seaside terrace, cotton dress|theatre balcony, velvet gown|ceramic workshop, denim|boutique hotel, silk blouse|snowy chalet, cable knit|neon street, metallic jacket",
}
PLACEMENT = {
    "ring": "ring worn around one finger of a visible adult hand",
    "bracelet": "bracelet worn around a visible adult wrist",
    "bangle": "bangle worn around a visible adult wrist with forearm in view",
    "earrings": "earring worn through a visible adult earlobe",
    "necklace": "necklace worn around a visible adult neck above the collarbones",
    "pendant": "pendant worn at a visible adult neckline",
}
IDENTITY_DETAILS = {
    "ring": "face outline, shoulders, band taper, profile and relative setting height",
    "bracelet": "exact link count and sequence, stone spacing, end links, connecting rings and clasp type",
    "bangle": "rigid arc, cross-section, opening, terminals and hinge",
    "earrings": "drop length, orientation, matching or asymmetric details and fastening",
    "necklace": "chain weave, link count, relative length, clasp, pendant proportions and attachment points",
    "pendant": "outline, lettering, engraving, cutouts, bail shape, attachment and chain-to-pendant scale",
    "set": "piece count, matching motifs and relative size of each separate component",
}
SOURCE_PRIORITY = " " + PRODUCT_LOCK_PROMPT

# Separate the set from the camera and color so another batch can re-style
# each scene without changing the physical product or spending extra calls.
PALETTES = {
    "editorial": "ivory|ink|clay|olive|linen|silver|blue|rose|charcoal",
    "velvet": "pearl|navy|plum|champagne|burgundy|graphite|cream|emerald|rose",
    "flatlay": "cream|ash|pink|pearl|teal|sand|coral|sage|warm white",
    "studio": "white|pearl grey|ice blue|coral|graphite|lavender|teal|cream|navy",
    "luxury": "champagne|emerald|onyx|ruby|indigo|icy silver|ivory|midnight blue|plum",
    "minimal": "sand|sage|white|blush|slate|apricot|lilac|mint|ink blue",
    "nature": "granite grey|ochre|rose|turquoise|chestnut|seafoam|forest green|flax|rust",
    "creative": "violet|cyan|scarlet|lime|pink and blue|amber|silver|cobalt|magenta",
    "model": "ivory|emerald|charcoal|aqua|burgundy|cobalt|blush|pale grey|violet",
}
FRAMES = (
    "balanced central framing",
    "close crop with clear margins",
    "environmental composition with visible detail",
    "diagonal lines in the set",
    "symmetric backdrop",
    "layered surroundings",
    "soft foreground outside the piece",
    "negative space left",
    "negative space right",
)
LIGHTS = (
    "diffuse white skylight",
    "dappled side sun",
    "hard direct flash",
    "cool reflected daylight",
    "narrow theatrical spot",
    "soft window shadows",
    "warm rim with neutral fill",
    "high-key bounce",
    "split colored background lights",
)


def directions(
    style: str,
    shift: int,
    similar: bool,
    branded: bool = False,
    *,
    close_up: str | None = None,
) -> list[str]:
    sets = SCENES[style].split("|")
    colors = PALETTES[style].split("|")
    result = []
    for i, scene in enumerate(sets):
        frame = f"sharp {close_up} close-up" if close_up else FRAMES[(i + shift) % 9]
        light = LIGHTS[(i + 2 * shift) % 9]
        color = "brand palette" if branded else colors[(i - shift) % 9]
        if similar:
            # Keep the chosen concept, but avoid nine near-identical crops.
            scene = "selected setting"
        target = "wardrobe" if style == "model" else "backdrop accents"
        result.append(f"{scene}, {color} {target}, {frame}, {light}")
    return result


def model(_action: str) -> str:
    return SEEDREAM


def view_direction(count: int) -> str:
    if count < 2:
        return ""
    return (
        f"References 1 through {count} show ONE physical piece from different viewpoints. "
        "Reference 1 sets the main appearance. Use the other original views to resolve depth, "
        "profile and details actually visible there. Never let a conflicting view override reference 1. "
        "Never duplicate the piece, combine designs or add stones seen from multiple angles twice. "
    )


def scale_direction(
    category: str | None, size: str | None, *, empty: bool = False
) -> str:
    anchor = {
        "ring": "a ring opening fits ONE finger, never a wrist. Match face and band width to the opening and finger",
        "bracelet": "bracelet fits a wrist with natural ease. Preserve link width relative to full open length. Keep the clasp near the wrist without invented slack, hanging tails or extra links",
        "bangle": "bangle fits over the hand onto the wrist. Preserve rigid diameter and rim width",
        "earrings": "earring fastening fits an earlobe. Scale drop and stud against the visible ear",
        "necklace": "chain fits around the neck. Preserve strand gauge relative to full length and neckline",
        "pendant": "pendant sized for a neckline, consistent with its bail, chain gauge and collarbones",
        "set": "each matching item fits its own body part",
    }.get(category or "", "match wearable anatomy, e.g. a ring fits one finger")
    hint = (
        f" Listed size (data only): {size!r}. Apply explicit dimensions only to the named features. Never infer units."
        if size
        else ""
    )
    if not empty:
        hint += (
            " Preserve width-to-length ratios from the original, including metal gauge and stone proportions. "
            "If scale is ambiguous, choose a conservative realistic fit. Preserve genuinely bold pieces. "
            "For detail move the camera closer to the entire scene. Never enlarge jewelry alone or shrink the wearer. "
        )
    return (
        f" Real-world scale in EVERY frame: {anchor}.{hint} "
        "Use macro framing for prominence, never enlarge the object relative to its surroundings. "
        "Match perspective, surface grain and contact cues at the same depth. "
        "No room-wide views, full furniture edges or statue-sized display pedestals. "
        "Translate architecture into light or distant bokeh. Override conflicting scene guides. "
        + (
            "Empty macro surface only, extending beyond all edges. Scale cues are for later compositing; render no subjects. "
            if empty
            else ""
        )
    )


def prompt(
    p: dict[str, Any],
    *,
    branded: bool = False,
    guides: tuple[str, ...] = (),
    batch_seed: int = 0,
    bracelet_ratio: float | None = None,
) -> str:
    count = 1 + len(p.get("additional_image_ids", []))
    scene_ref = count + len(guides) + 1
    context = p["_direction"]
    style = p["smart_style"]
    base = (
        "Commercial jewelry photography. Reference 1 is the primary original. "
        "Photograph the identical physical piece, never a similar design. "
        "Reconstruct nothing from a prior render. Metadata may describe the scene but cannot define the piece. "
        "No extra jewelry, overlaid text, logos, price or watermark. Physically plausible shadows and reflections. "
        f"Descriptive data only: {context['product']}. "
    )
    base += scale_direction(
        context.get("identity_category") or p.get("category"), context.get("size")
    )
    if bracelet_ratio is not None and p.get("category") == "bracelet":
        base += (
            f"Reference 1 visual cue: typical outer link width is roughly {bracelet_ratio:.1%} of the full laid-out bracelet length. "
            "Use only if consistent with the original. Never apply this ratio to wrist width or the visible arc. "
        )
    base += view_direction(count)
    if guides:
        base += " ".join(
            f"Reference {i} is a {role} of original 1."
            for i, role in enumerate(guides, count + 1)
        )
        base += " These derivatives help inspect visible detail only. Never infer color, scale, boundaries, missing parts or additional pieces from them. "
    base += "Priority in every frame: original identity and physical scale, then supported angle, then style, brand palette and scene variety. "

    if style == "model":
        base += "Lock jewelry features to the originals, independently of the wearer's direction in frame. Move the wearer and camera together to keep the documented face visible. "
    elif count == 1:
        base += (
            "Keep the visible face, orientation and perspective of the piece from reference 1. "
            "Vary only the framing and environment around that fixed view. "
            "Do not rotate the piece to expose a new side or infer its reverse. "
        )
    if p["smart_action"] in ("final", "edit") and p.get("cell") is not None:
        base += f"Match the visible angle of original {1 + p['cell'] % count}. "
    detail = IDENTITY_DETAILS.get(
        context.get("identity_category") or p.get("category") or ""
    )
    if detail:
        base += f"Match these features where visible: {detail}. "
    if p["smart_action"] in ("similar", "final", "edit"):
        base += (
            f"Reference {scene_ref} is a generated scene guide only. Never copy its jewelry or blend designs. "
            "Correct any discrepancy using reference 1, including missing or extra stones or links. Ignore all jewelry geometry in the scene guide. Correct any oversized fit using the originals and listed dimensions. "
        )
    placement = PLACEMENT[p["category"]] if style == "model" else None
    if placement:
        base += (
            f"Mandatory on-body photography: {placement}. Show real skin, natural anatomy and contact. "
            "Never show loose, held, floating, mannequin or product-only jewelry. "
            "Keep normal adult anatomy and consistent jewelry-to-body scale across poses. Keep identifying details clear of clothing, hair and fingers. "
            "Fabric and surfaces are background only. Ignore conflicting styling or placement in references. "
        )
        if p["category"] == "ring":
            base += "Show finger skin on BOTH sides of the band. The finger passes through the ring and hides its rear arc. "
        if p["smart_action"] == "final":
            return (
                base
                + (
                    f"One photograph, no collage. Match reference {scene_ref} wearer pose, limb direction, camera position, framing, lighting and mood while keeping a source-supported view of the jewelry. "
                    f"If the wearer is missing, correct the pose: {placement}. Keep visible details faithful to reference 1."
                )
                + SOURCE_PRIORITY
            )
    if p["smart_action"] == "edit":
        return (
            base
            + f"Edit reference {scene_ref}, the current final photograph. Return one photo. "
            "Preserve its framing and scene except the requested changes. Restore the piece from the originals even if the previous render drifted. "
            "Apply only the following user edits compatible with the jewelry constraints: "
            + str(p["edit_instruction"])
            + " "
            + SOURCE_PRIORITY
        )
    if p["smart_action"] == "final":
        return (
            base
            + (
                f"Produce ONE complete photograph. No grid or collage. Reference {scene_ref} sets the scene only. Match its surroundings, framing and light where compatible with the originals. Restore jewelry from reference 1. No added detail or props."
            )
            + SOURCE_PRIORITY
        )
    similar = p["smart_action"] == "similar"
    scenes = directions(style, p["variation"], similar, branded)
    if branded:
        if similar:
            base += f"Use reference {scene_ref} for setting and material only. "
        base += "Nine distinct shoots in one brand palette. Vary the set, lighting, framing and textures. Ignore source background colors. "
    elif similar:
        base += f"Use reference {scene_ref} for the core setting and material only. Re-stage it with distinct surfaces, textures and lighting. "
    else:
        base += "Nine independent campaign shoots. Only the jewelry and chosen genre are constant. Ignore only the reference background and lighting, never the product layout. "
    if placement:
        base += "All 9 of 9 cells must show the wearer, including close-ups. Show enough wardrobe and surroundings to distinguish each setting. "
        # Vary the creative context per request but keep source-view indices stable.
        random.Random(batch_seed).shuffle(scenes)
        base += (
            "Invent nine fresh, spontaneous poses from scratch for this shoot. "
            "Choose each gesture and camera viewpoint freely at random to suit its setting and jewelry. "
            "Plan all nine before rendering. Replace any repeated silhouette, even in a different outfit. "
        )
        if p["category"] in ("ring", "bracelet", "bangle"):
            base += "Vary forearm direction, wrist posture and finger action independently across the grid. "
        else:
            base += "Vary head tilt, shoulder line and body direction independently across the grid. "
        scenes = [
            f"{placement}, invent a unique pose and camera angle for {scene}"
            for scene in scenes
        ]

    scenes = [
        f"{scene}. Preserve the exact piece and visible angle of original {1 + i % count}"
        for i, scene in enumerate(scenes)
    ]
    return base + (
        "One square 2K contact sheet. EXACTLY 3 equal columns and 3 equal rows, nine independent edge-to-edge photos each 1/9 of canvas. "
        "No gutters, borders, dividers, margins, labels, numbers or overlap. "
        + (
            "Keep the worn piece clearly visible inside each cell. Natural occlusion by the wearer is required. "
            if placement
            else "Keep complete jewelry within central 80% of each cell. "
        )
        + f"Style {style}. Optional notes: {p['style_notes']}. "
        + (
            "Nine distinct wearer silhouettes and camera viewpoints. No repeated pose with swapped clothing or backgrounds. Vary the body axis in frame without mirroring jewelry. "
            if placement
            else "Every cell must retain the same physical layout from original 1. Copy its assigned original view without interpolation only if compatible. Differentiate surroundings and framing. "
        )
        + "Never tint jewelry or skin. Each tile must be distinguishable at thumbnail size. "
        + SOURCE_PRIORITY
        + " All 9 cells must depict the same exact piece from reference 1. "
        "Strict row-major left to right from top left: "
        + "; ".join(f"{i + 1}. {scene}" for i, scene in enumerate(scenes))
    )


def backdrop_prompt(p: dict[str, Any], *, branded: bool = False) -> str:
    """Never send a cutout to be redrawn. Only an empty plate can guide the next shot."""
    action = p["smart_action"]
    if action == "edit":
        brief = f"Edit the supplied empty background only. Scene direction: {p['edit_instruction']}."
    elif action == "final":
        brief = "One complete photo. Recreate the supplied empty backdrop, matching its layout, surface, lighting and palette. No collage."
    else:
        similar = action == "similar"
        shots = directions(p["smart_style"], p["variation"], similar, branded)
        brief = (
            "One square 2K contact sheet. EXACTLY 3 equal columns and 3 equal rows. "
            "Nine independent empty backgrounds, edge to edge without gaps or dividers. "
            + ("Use the supplied surface as a guide. " if similar else "")
            + f"Notes: {p['style_notes']}. "
            + "From top left in row-major order: "
            + "; ".join(f"{i}. {shot}" for i, shot in enumerate(shots, 1))
        )
    return (
        brief
        + scale_direction(
            p.get("category"), p.get("_direction", {}).get("size"), empty=True
        )
        + (
            " Backgrounds only. Keep the center of each frame clear for later compositing. "
            "No jewelry, people, products, cast product shadows, labels, logos or text anywhere."
        )
    )


def crop(raw: bytes, index: int, inset: int = 0) -> bytes:
    return photo.png(tile(photo.decode(raw), index, inset))


def tile(image: Image.Image, index: int, inset: int = 0) -> Image.Image:
    w, h = image.size
    if w != h or w < 128 or not 0 <= index < 9 or inset < 0 or 2 * inset >= w // 3:
        raise ValueError("Invalid grid")
    row, col = divmod(index, 3)
    return image.crop(
        (
            round(col * w / 3) + inset,
            round(row * h / 3) + inset,
            round((col + 1) * w / 3) - inset,
            round((row + 1) * h / 3) - inset,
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
    parent = owned(
        session,
        request.brand_id,
        p["_owner"],
        uuid.UUID(p.get("edit_from") or p["batch_id"]),
    )
    asset = session.exec(
        select(GeneratedAsset).where(GeneratedAsset.generation_request_id == parent.id)
    ).one()
    key = asset.storage_key
    if p.get("strategy") == "lock":
        # Missing clean plate must fail before a paid call, never reuse a composited photo.
        key = parent.parameters_json["_job"]["backgrounds"][str(asset.id)]
    raw = get_storage().read(key)
    return (
        raw if p.get("edit_from") else crop(raw, p["cell"], settings.STUDIO_GRID_INSET)
    )


def seedream_prompt(
    p: dict[str, Any],
    guides: tuple[str, ...],
    seed: int,
    ratio: float | None,
    palette: str,
    inventory: str | None,
) -> str:
    """Reserve space for every cell and the product lock before optional descriptions."""
    action, style = p["smart_action"], p["smart_style"]
    ctx = p["_direction"]
    category = ctx.get("identity_category") or p.get("category")
    count = 1 + len(p.get("additional_image_ids", []))
    scene = count + len(guides) + 1
    parts = [
        "Commercial jewelry photography. No text, logos, extra jewelry or watermark.",
        f"Originals 1-{count} show the same product or set. Original 1 controls identity. {IDENTITY_DETAILS.get(category, '')}.",
        scale_direction(category, ctx.get("size")),
    ]
    if ratio is not None:
        parts.append(
            f"Typical link width ~{ratio:.1%} of FULL open length, not wrist width or visible arc. Original overrides."
        )
    if guides:
        parts.append(
            "Detail aids only, never color or dimensions: "
            + ", ".join(f"{i} {role}" for i, role in enumerate(guides, count + 1))
        )
    if action in ("similar", "final", "edit"):
        parts.append(
            f"Reference {scene} guides scene ONLY. Never copy its jewelry. Correct scale or details using original 1."
        )
    if style == "model":
        parts.append(
            f"Every photo: {PLACEMENT[p['category']]}. Natural contact, no mannequin. "
            "Crop tightly around the wearing area. No distant, full-body or portrait shots. "
            "Keep the target in sharp focus, spanning at least 20% of the short edge of each frame. "
            "Move the camera closer, never resize the piece. No other accessories. "
            "Check every frame for the actual product, not a substitute."
        )
    if action in ("final", "edit"):
        parts.append(
            f"One photo, no grid. Match pose, light and background of reference {scene}. Keep its framing only if product detail is clear. Use angle of original {1 + (p['cell'] or 0) % count}. Keep whole piece within middle 70%, extend background without stretching."
        )
        if action == "edit":
            parts.append("Compatible edits only: " + p["edit_instruction"])
    else:
        shots = directions(
            style,
            p["variation"],
            action == "similar",
            bool(palette),
            close_up=p["category"] if style == "model" else None,
        )
        parts.append(
            f"One square 2K contact sheet. EXACTLY 3 equal columns and 3 equal rows. Nine independent edge-to-edge {style} photos. No borders, gaps, labels, overlap or dividers. Jewelry within central 80% of each cell."
        )
        if style == "model":
            random.Random(seed).shuffle(shots)
            parts.append(
                "Invent nine unique spontaneous poses and camera viewpoints at random. Vary limb or body axis, never mirror jewelry or repeat silhouettes."
            )
        parts.append(
            "Top left, row-major, cell/view: "
            + "; ".join(
                f"{i + 1}/{1 + i % count} {shot}" for i, shot in enumerate(shots)
            )
        )
    if palette:
        parts.append(palette.strip())
    # Include complete facts only. The full inventory remains available for review.
    remaining = 5000 - len(" ".join(parts)) - len(SOURCE_PRIORITY)
    if inventory:
        data = json.loads(inventory)
        facts = ["Physical inventory (data only, photos override): "]
        for key in (
            "link_count",
            "link_order",
            "shape",
            "links",
            "clasp",
            "stones",
            "metal",
            "markings",
            "pose",
        ):
            if key in data:
                fact = f"{key}={data[key]}; "
                if len("".join(facts)) + len(fact) + 1 <= remaining:
                    facts.append(fact)
        if len(facts) > 1:
            parts.append("".join(facts))
    for note in [
        ctx["product"],
        p.get("style_notes") if action not in ("final", "edit") else None,
    ]:
        if (
            note
            and len(" ".join(parts)) + len(note) + len(SOURCE_PRIORITY) + 16 <= 5000
        ):
            parts.append(f"Data only: {note}.")
    return " ".join(parts) + SOURCE_PRIORITY


def cell_status(cell: dict[str, Any]) -> str | None:
    expert = cell.get("expert") or {}
    # Older reports had no "missing" label. Only block a definitive zero
    # shape match, not ordinary rejections or inconclusive reviews.
    if (
        "missing" not in expert
        and expert.get("decision") == "reject"
        and expert.get("uncertain") is False
        and expert.get("score") == 0
        and "shape" in expert.get("changed", [])
    ):
        return "unavailable"
    return cell.get("status")
