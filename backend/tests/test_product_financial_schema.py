from decimal import Decimal

import pytest
from pydantic import ValidationError
from fastapi import HTTPException

from app.modules.products.api import _validate_financial_values
from app.modules.products.schemas import ProductCreate


def test_financial_values_optional_and_zero_preserved():
    blank = ProductCreate(name="Ring", category="ring")
    assert blank.tax_amount is None
    filled = ProductCreate(name="Ring", category="ring", tax_type="fixed", tax_amount="0")
    assert filled.tax_amount == Decimal("0")
    _validate_financial_values("per_gram", Decimal("0"), "fixed", Decimal("0"))


@pytest.mark.parametrize("value", ["-1", "1.234", "1000000000000"])
def test_invalid_amounts_rejected(value):
    with pytest.raises(ValidationError):
        ProductCreate(name="Ring", category="ring", tax_amount=value)


@pytest.mark.parametrize("values", [("fixed", None, None, None), (None, None, "percentage", Decimal("101"))])
def test_invalid_pairs_and_tax_percentage_rejected(values):
    with pytest.raises(HTTPException):
        _validate_financial_values(*values)


def test_persian_and_arabic_digits_and_decimal_separator():
    product = ProductCreate(name="Ring", category="ring", weight_grams="۳٫۲۷۵", tax_type="percentage", tax_amount="١٢٫٥")
    assert product.weight_grams == "3.275"
    assert product.tax_amount == Decimal("12.5")
