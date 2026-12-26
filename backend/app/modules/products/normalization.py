"""Deterministic text normalization for product input and search.

Pure string helpers only: no AI, no external services.
"""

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
