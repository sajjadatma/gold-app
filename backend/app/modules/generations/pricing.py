from fastapi import HTTPException

from app.core.config import settings


def price(resolution: str, count: int, sheet: bool, provider: str, model: str) -> dict:
    if not 1 <= count <= min(10, settings.STUDIO_MAX_PREVIEWS) or (
        sheet and (not settings.STUDIO_SHEETS or count not in (4, 6, 10))
    ):
        raise HTTPException(422, "Unsupported preview quantity")
    if resolution != "1K" and provider not in ("fake", "kie"):
        raise HTTPException(422, "Unsupported resolution")
    units = settings.STUDIO_PRICES.get(resolution, 0)
    if units < 1:
        raise HTTPException(422, "Missing price")
    calls = 1 if sheet else count
    rate = (
        settings.KIE_PRICES.get(f"{model}:{resolution}") if provider == "kie" else None
    )
    return {
        "resolution": resolution,
        "units": units * calls,
        "price_version": settings.STUDIO_PRICE_VERSION,
        "estimated": rate * calls if rate is not None else None,
        "actual": None,
        "settlement": "reserved",
        "index": 0,
    }
