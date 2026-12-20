"""Fixed product-lock prompt: every image prompt must end with it so the
model preserves the jewelry and changes only scene elements."""

from app.modules.generations.service import (
    PRODUCT_LOCK_PROMPT,
    build_edit_prompt,
    build_prompt,
)
from app.modules.products.models import Product


def _product() -> Product:
    return Product(
        brand_id=__import__("uuid").uuid4(),
        name="Solitaire Ring",
        category="ring",
        metal_type="gold",
        metal_color="yellow",
        stone_type="diamond",
    )


def test_product_lock_prompt_is_fixed_and_explicit() -> None:
    assert PRODUCT_LOCK_PROMPT.startswith("PRODUCT LOCK")
    lowered = PRODUCT_LOCK_PROMPT.lower()
    for term in (
        "exactly unchanged",
        "do not redraw",
        "silhouette",
        "stone count",
        "prong",
        "metal color",
        "only the background",
    ):
        assert term in lowered, term


def test_generation_prompt_ends_with_product_lock() -> None:
    prompt = build_prompt("studio", {}, _product(), None, "Luxury editorial")
    assert prompt.endswith(PRODUCT_LOCK_PROMPT)


def test_edit_prompt_ends_with_product_lock() -> None:
    prompt = build_edit_prompt({}, _product(), "remove background")
    assert prompt.endswith(PRODUCT_LOCK_PROMPT)
