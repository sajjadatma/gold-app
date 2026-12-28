"""Deterministic text normalization for product input and search.

Pure string helpers only: no AI, no external services.
"""

import re
from decimal import Decimal

# Persian and Arabic digit variants accepted in numeric input.
_PERSIAN_TO_LATIN = str.maketrans("۰۱۲۳۴۵۶۷۸۹", "0123456789")
_ARABIC_TO_LATIN = str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")


def to_latin_digits(text: str) -> str:
    """Convert Persian/Arabic-Indic digits to Latin digits."""
    return text.translate(_PERSIAN_TO_LATIN).translate(_ARABIC_TO_LATIN)


def normalize_whitespace(text: str) -> str:
    """Trim and collapse internal whitespace."""
    return " ".join(text.split())


def clean_optional_text(value: str | None) -> str | None:
    """Strip an optional text field; treat blank as absent."""
    if value is None:
        return None
    cleaned = normalize_whitespace(value)
    return cleaned or None


def normalize_sku(value: str | None) -> str | None:
    """Canonical SKU form: Persian char variants folded, digits to Latin,
    uppercased, trimmed. Must stay in sync with the sku_normalized backfill
    in migration b5a9c3e1d7f8."""
    if value is None:
        return None
    cleaned = value.strip().replace("ي", "ی").replace("ك", "ک")
    cleaned = to_latin_digits(cleaned).upper()
    return cleaned or None


_WEIGHT_RE = re.compile(r"^\d{1,6}(\.\d{1,3})?$")
_MAX_WEIGHT = Decimal("999999.999")


def parse_weight_grams(value: str | None) -> str | None:
    """Validate a weight in grams (Persian or Latin digits, 3 decimals max).

    Returns the canonical Latin-digit string; empty input stays absent.
    """
    if value is None:
        return None
    cleaned = to_latin_digits(value.strip()).replace("٫", ".")
    if not cleaned:
        return None
    if not _WEIGHT_RE.fullmatch(cleaned):
        raise ValueError("Weight must be a number in grams with up to 3 decimals")
    weight = Decimal(cleaned)
    if weight <= 0 or weight > _MAX_WEIGHT:
        raise ValueError("Weight must be a positive number in grams")
    return cleaned
