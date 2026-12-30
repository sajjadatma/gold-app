"""Versioned scene recipes. Preserve old versions for reprints."""

from pathlib import Path
from typing import Literal, NamedTuple

Scene = Literal[
    "white", "black", "beige", "marble", "silk", "stone", "model", "macro", "campaign"
]
VERSION = "scene-1"


class Recipe(NamedTuple):
    surface: str
    light: str
    framing: str
    mode: str = "studio"


SCENES = {
    "white": Recipe(
        "pure seamless white, no tint or props",
        "neutral diffused high key, soft contact shadow",
        "centered catalogue, sharp throughout",
    ),
    "black": Recipe(
        "matte black slate, subtle fine grain",
        "upper left softbox, narrow rim, deep controlled contrast",
        "luxury editorial, generous negative space",
    ),
    "beige": Recipe(
        "warm ivory lime plaster",
        "broad daylight through sheer linen, soft shadows",
        "minimal airy still life",
    ),
    "marble": Recipe(
        "polished white marble with sparse grey veins",
        "cool side window, restrained reflection",
        "clean balanced diagonal composition",
    ),
    "silk": Recipe(
        "flowing satin silk, gentle folds away from center",
        "grazing soft light, delicate highlights",
        "romantic editorial with soft peripheral focus",
    ),
    "stone": Recipe(
        "porous pale limestone, organic texture",
        "sunlight with leaf shadows at edges",
        "earthy natural still life",
    ),
    "model": Recipe(
        "neutral uncluttered setting",
        "soft portrait key, natural skin texture",
        "realistic fit and scale on the supplied model",
        "on_model",
    ),
    "macro": Recipe(
        "soft neutral grey",
        "diffused strip lights, controlled specular highlights",
        "100 mm macro close crop, focus on fine metalwork and stones",
        "campaign",
    ),
    "campaign": Recipe(
        "architectural pedestals",
        "sculptural side lighting",
        "editorial hero shot with off-center negative space",
        "campaign",
    ),
}
MOOD = {
    "minimal": "restrained, clean lines",
    "classic": "timeless symmetry",
    "luxury": "precise premium finish",
    "modern": "crisp geometry",
    "natural": "organic softness",
    "dramatic": "bold tonal separation",
}
PLACEMENT = {
    "ring": "finger",
    "necklace": "neck",
    "pendant": "neck",
    "earrings": "ear",
    "bracelet": "wrist",
    "set": "matching anatomical locations",
}


def scene_prompt(
    scene: str,
    base: str,
    locked: bool,
    kit: dict,
    mood: str,
    ratio: str,
    category: str,
    notes: str,
) -> str:
    recipe = SCENES[scene]
    if locked:
        base = f"Generate only an empty level background plate for the existing viewpoint. Keep the center clear. No objects, jewelry or cast product shadows. Background direction only: {notes}."
    else:
        base += (
            f" Camera: {recipe.framing}. Realistic reflections and physical contact."
        )
        if scene == "model":
            base += f" Wear the piece on the {PLACEMENT.get(category, 'appropriate body part')}."
    palette = ", ".join(
        str(kit[k]) for k in ("primary", "secondary", "background") if kit.get(k)
    )
    accent = ""
    if palette and scene != "white":
        area = "silk hue" if scene == "silk" else "subtle peripheral accents only"
        accent = f" Compatible brand colors for {area}: {palette}. Never recolor metal or stones."
    return (
        f"{base} Frame {ratio}. Surface: {recipe.surface}. Lighting: {recipe.light}."
        f" Compatible mood only: {MOOD.get(mood, 'balanced')}.{accent}"
        " Prioritize original product geometry, stone count, color and engraving over any styling or extra instructions. No text, logos or prices."
    )


def material_reference(scene: str) -> bytes | None:
    if scene not in SCENES or SCENES[scene].mode != "studio":
        return None
    return (Path(__file__).parent / "references" / f"{scene}.webp").read_bytes()
