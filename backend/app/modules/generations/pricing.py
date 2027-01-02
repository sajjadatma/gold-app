from fastapi import HTTPException

from app.core.config import settings
from app.providers.kie import SEEDREAM

# Studio Zar prices are independent of Seedream reference-image costs.
_GPT = {"1K": 6, "2K": 10, "4K": 16}
_RATES = {
    SEEDREAM: {"1K": 4, "2K": 6},
    "gpt-image-2": _GPT,
    "gpt-image-2-5-sunburst": _GPT,
    "gpt-image-2-5-flare": _GPT,
    "nano-banana-3": {"1K": 4, "2K": 6, "4K": 9},
}


def tariffs(provider: str, model: str) -> dict[str, int]:
    if provider != "kie":
        return settings.STUDIO_PRICES
    model = model.removesuffix("-image-to-image").removesuffix("-text-to-image")
    rates = {}
    for size, default in _RATES.get(model, {}).items():
        rate = settings.KIE_PRICES.get(f"{model}:{size}", default)
        if rate >= 1 and float(rate).is_integer():
            rates[size] = int(rate)
    return rates


def price(resolution: str, count: int, sheet: bool, provider: str, model: str) -> dict:
    if not 1 <= count <= min(10, settings.STUDIO_MAX_PREVIEWS) or (
        sheet and (not settings.STUDIO_SHEETS or count not in (4, 6, 10))
    ):
        raise HTTPException(422, "Unsupported preview quantity")
    if resolution != "1K" and provider not in ("fake", "kie"):
        raise HTTPException(422, "Unsupported resolution")
    units = tariffs(provider, model).get(resolution, 0)
    if units < 1:
        raise HTTPException(422, "Missing price")
    calls = 1 if sheet else count
    return {
        "resolution": resolution,
        "units": units * calls,
        "price_version": "kie-zar-v1"
        if provider == "kie"
        else settings.STUDIO_PRICE_VERSION,
        "estimated": units * calls if provider == "kie" else None,
        "actual": None,
        "settlement": "reserved",
        "index": 0,
    }


def seedream_credits(resolution: str, references: int) -> float:
    # Kie charges per output plus each submitted original, guide and selection.
    return ({"1K": 360, "2K": 630}[resolution] + 144 * references) / 100
