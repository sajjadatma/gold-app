"""One calculation for previews and saved quotes. Money is in toman."""

import json
from datetime import UTC, datetime
from fractions import Fraction
from http.client import HTTPException, HTTPSConnection
from typing import Annotated, Literal, Self
from urllib.parse import urlencode

from pydantic import BaseModel, Field, model_validator

from app.core.config import settings

# Canonical ASCII strings avoid JSON float conversion and preserve typed values.
Amount = Annotated[str, Field(pattern=r"^[0-9]{1,15}(\.[0-9]{1,3})?$")]
Purity = Annotated[str, Field(pattern=r"^([1-9][0-9]{0,2}|1000)$")]
Percent = Annotated[str, Field(pattern=r"^([0-9]{1,2}(\.[0-9]{1,3})?|100(\.0{1,3})?)$")]


class Terms(BaseModel):
    purity: Purity
    fee_type: Literal["percentage", "fixed", "per_gram"]
    fee: Amount
    profit: Percent
    tax: Percent
    deduction_type: Literal["percentage", "fixed"]
    deduction: Amount

    @model_validator(mode="after")
    def valid_rates(self) -> Self:
        for kind, value in [
            (self.fee_type, self.fee),
            (self.deduction_type, self.deduction),
        ]:
            if kind == "percentage" and Fraction(value) > 100:
                raise ValueError("Invalid percentage")
        return self


class PricingPreferences(Terms):
    purchases: dict[Purity, Purity]
    minutes: int = Field(ge=1, le=10080)


class PricingItem(Terms):
    name: str = Field(max_length=255)
    gross: Amount
    accessory: Amount
    purchase: Purity
    discount: Amount


class QuoteInput(BaseModel):
    mode: Literal["sell", "buy", "exchange"]
    rate: Amount
    minutes: int = Field(ge=1, le=10080)
    sell: list[PricingItem]
    buy: list[PricingItem]

    @model_validator(mode="after")
    def complete(self) -> Self:
        if (
            Fraction(self.rate) <= 0
            or bool(self.sell) != (self.mode != "buy")
            or bool(self.buy) != (self.mode != "sell")
        ):
            raise ValueError("Incomplete quotation")
        return self


def money(value: Fraction) -> str:
    # Round to whole toman once per payable line, half up.
    return str((2 * value.numerator + value.denominator) // (2 * value.denominator))


class Line(BaseModel):
    net: str
    gram: str
    gold: str
    fee: str
    profit: str
    tax: str
    deduction: str
    total: str


def calculate(item: PricingItem, rate: Fraction, buy: bool) -> Line:
    net = Fraction(item.gross) - Fraction(item.accessory)
    if net <= 0:
        raise ValueError("وزن خالص باید بیشتر از صفر باشد.")
    gram = rate * int(item.purchase if buy else item.purity) / 750
    gold = gram * net
    fee = profit = tax = deduction = Fraction(0)
    if buy:
        deduction = Fraction(item.deduction)
        if item.deduction_type == "percentage":
            deduction *= gold / 100
        total = gold - deduction
    else:
        fee = Fraction(item.fee)
        if item.fee_type == "percentage":
            fee *= gold / 100
        elif item.fee_type == "per_gram":
            fee *= net
        profit = (gold + fee) * Fraction(item.profit) / 100
        tax = (profit + fee) * Fraction(item.tax) / 100
        total = gold + fee + profit + tax - Fraction(item.discount)
    if total < 0:
        raise ValueError("تخفیف یا کسورات از مبلغ قطعه بیشتر است.")
    return Line(
        net=decimal_text(net),
        gram=money(gram),
        gold=money(gold),
        fee=money(fee),
        profit=money(profit),
        tax=money(tax),
        deduction=money(deduction),
        total=money(total),
    )


def decimal_text(weight: Fraction) -> str:
    whole, part = divmod(int(weight * 1000), 1000)
    return f"{whole}.{part:03}".rstrip("0").rstrip(".")


class GoldQuote(BaseModel):
    brand: str
    created: datetime
    inputs: QuoteInput
    sell: list[Line]
    buy: list[Line]
    sell_total: str
    buy_total: str
    weight: str
    total: str
    direction: Literal["customer", "store", "settled"]


def quote(data: QuoteInput, brand: str) -> GoldQuote:
    rate = Fraction(data.rate)
    sales = [calculate(i, rate, False) for i in data.sell]
    purchases = [calculate(i, rate, True) for i in data.buy]
    sell = sum(int(i.total) for i in sales)
    buy = sum(int(i.total) for i in purchases)
    diff = sell - buy
    weight = sum((Fraction(i.net) for i in sales + purchases), Fraction(0))
    return GoldQuote(
        brand=brand,
        created=datetime.now(UTC),
        inputs=data,
        sell=sales,
        buy=purchases,
        sell_total=str(sell),
        buy_total=str(buy),
        weight=decimal_text(weight),
        total=str(abs(diff)),
        direction="customer" if diff > 0 else "store" if diff < 0 else "settled",
    )


class GoldRate(BaseModel):
    rate: Amount
    updated: datetime


def market_rate() -> GoldRate | None:
    if not settings.NAVASAN_API_KEY or not settings.NAVASAN_UNIT:
        return None
    # The API key is in the query string. Avoid clients that log request URLs.
    connection = HTTPSConnection("api.navasan.tech", timeout=4)
    try:
        params = urlencode({"api_key": settings.NAVASAN_API_KEY, "item": "18ayar"})
        connection.request("GET", f"/latest/?{params}")
        response = connection.getresponse()
        if response.status != 200:
            return None
        row = json.loads(response.read(262144))["18ayar"]
        updated = datetime.fromtimestamp(int(row["timestamp"]), UTC)
        value = str(row["value"])
        if (
            not value.isascii()
            or not value.isdigit()
            or len(value) > 16
            or int(value) <= 0
            or updated > datetime.now(UTC)
        ):
            return None
        amount = Fraction(int(value), 10 if settings.NAVASAN_UNIT == "IRR" else 1)
        return GoldRate(rate=decimal_text(amount), updated=updated)
    except HTTPException, ValueError, OSError, TypeError, OverflowError, KeyError:
        return None
    finally:
        connection.close()
