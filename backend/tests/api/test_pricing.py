from fractions import Fraction

import pytest

from app.modules.brands.pricing import PricingItem, QuoteInput, calculate, quote


def item(**fields):
    return PricingItem(
        **{
            **{
                "name": "",
                "gross": "3.25",
                "accessory": "0",
                "purity": "750",
                "purchase": "750",
                "fee_type": "percentage",
                "fee": "10",
                "profit": "7",
                "tax": "10",
                "discount": "0",
                "deduction_type": "fixed",
                "deduction": "0",
            },
            **fields,
        }
    )


rate = Fraction(15000000)


def test_sale():
    line = calculate(item(), rate, False)
    assert (line.gold, line.fee, line.profit, line.tax, line.total) == (
        "48750000",
        "4875000",
        "3753750",
        "862875",
        "58241625",
    )
    assert calculate(item(fee_type="per_gram", fee="1000"), rate, False).fee == "3250"
    assert (
        calculate(
            item(fee_type="fixed", fee="1000", profit="0", tax="0", discount="500"),
            rate,
            False,
        ).total
        == "48750500"
    )
    for p in ("585", "750", "875", "916", "999", "697", "1", "1000"):
        assert calculate(item(purity=p), rate, False).gram == str(20000 * int(p))
    assert (
        calculate(item(gross="0.001", fee="0", profit="0"), Fraction(1500), False).total
        == "2"
    )


def test_purchase():
    buy = item(gross="10", accessory="0.5", purchase="740")
    line = calculate(buy, rate, True)
    assert (line.net, line.total) == ("9.5", "140600000")
    assert (
        calculate(
            item(
                purity="585",
                purchase="580",
                gross="1",
                deduction_type="percentage",
                deduction="10",
            ),
            rate,
            True,
        ).total
        == "10440000"
    )
    assert calculate(item(gross="1", deduction="200"), rate, True).total == "14999800"


@pytest.mark.parametrize(
    "fee,total,direction",
    [
        ("35000000", "44400000", "customer"),
        ("0", "40600000", "store"),
        ("40600000", "0", "settled"),
    ],
)
def test_exchange(fee, total, direction):
    sale = item(gross="5", profit="0", tax="0", fee_type="fixed", fee=fee)
    other = item(gross="5", profit="0", tax="0", fee="0")
    data = QuoteInput(
        mode="exchange",
        rate=str(rate),
        minutes=10,
        sell=[sale, other]
        if direction == "customer"
        else [sale.model_copy(update={"gross": "6.667", "discount": "5000"})],
        buy=[item(gross="9.5", purchase="740")],
    )
    result = quote(data, "sample")
    assert (result.total, result.direction) == (total, direction)


@pytest.mark.parametrize(
    "params",
    [
        {"purity": "0"},
        {"purchase": "1001"},
        {"gross": "-1"},
        {"gross": "NaN"},
        {"gross": ""},
        {"accessory": "4"},
        {"tax": "101"},
        {"discount": "60000000"},
    ],
)
def test_invalid(params):
    with pytest.raises(ValueError):
        calculate(item(**params), rate, False)


def test_history(client, db, normal_user_token_headers):
    from tests.api.test_brands import (
        _brand_url,
        _create_brand,
        _create_user_and_headers,
    )

    h = normal_user_token_headers
    brand = _brand_url(_create_brand(client, h)["id"])
    url = brand + "/pricing"
    other = _brand_url(_create_brand(client, h)["id"]) + "/pricing"
    email, manager = _create_user_and_headers(client, db)
    assert client.get(url + "/history", headers=manager).status_code == 404
    client.post(
        brand + "/members", headers=h, json={"email": email, "role": "content_manager"}
    )
    prefs = client.get(url, headers=h).json()
    prefs.update(purchases={"750": "740"}, profit="7")
    assert client.put(url, headers=manager, json=prefs).status_code == 403
    assert client.put(url, headers=h, json=prefs).status_code == 200
    assert client.get(url, headers=manager).json() == prefs
    assert client.get(other, headers=h).json()["purchases"] == {}
    data = {
        "mode": "sell",
        "minutes": 10,
        "rate": str(rate),
        "sell": [item().model_dump()],
        "buy": [],
    }
    assert (
        client.post(url + "/quote", json=data, headers=h).json()["total"] == "58241625"
    )
    assert client.get(url + "/history", headers=h).json() == []
    for n in [*range(21), 20]:
        data["sell"][0]["name"] = str(n)
        assert (
            client.post(url + "/quote?save=true", json=data, headers=h).status_code
            == 200
        )
    history = client.get(url + "/history", headers=h).json()
    assert [row["inputs"]["sell"][0]["name"] for row in history] == list(
        map(str, range(20, 0, -1))
    )
    assert client.get(url + "/history", headers=manager).json() == []
    assert client.get(other + "/history", headers=h).json() == []


def test_rate(monkeypatch):
    import json
    from unittest.mock import patch

    from app.modules.brands.pricing import market_rate, settings

    with patch("app.modules.brands.pricing.HTTPSConnection") as connection:
        monkeypatch.setattr(settings, "NAVASAN_API_KEY", None)
        assert market_rate() is None
        connection.assert_not_called()
        monkeypatch.setattr(settings, "NAVASAN_API_KEY", "mock")
        monkeypatch.setattr(settings, "NAVASAN_UNIT", "IRR")
        response = connection.return_value.getresponse.return_value
        response.status = 200
        response.read.return_value = json.dumps(
            {"18ayar": {"value": "150000000", "timestamp": 1700000000}}
        )
        assert market_rate().rate == "15000000"
        monkeypatch.setattr(settings, "NAVASAN_UNIT", "IRT")
        assert market_rate().rate == "150000000"
        response.read.return_value = "{}"
        assert market_rate() is None
        connection.return_value.request.side_effect = TimeoutError
        assert market_rate() is None


@pytest.mark.parametrize("invalid_rate", ["0", "-1", "NaN", "Infinity", ""])
def test_missing_rate(invalid_rate):
    with pytest.raises(ValueError):
        QuoteInput(mode="sell", minutes=10, rate=invalid_rate, sell=[item()], buy=[])


def test_multiple_purchase_items_and_deduction_limit():
    data = QuoteInput(
        mode="buy",
        minutes=10,
        rate=str(rate),
        sell=[],
        buy=[item(gross="1"), item(gross="2", purity="585", purchase="585")],
    )
    result = quote(data, "sample")
    assert (result.buy_total, result.weight, result.direction) == (
        "38400000",
        "3",
        "store",
    )
    with pytest.raises(ValueError):
        calculate(item(gross="1", deduction="15000001"), rate, True)
