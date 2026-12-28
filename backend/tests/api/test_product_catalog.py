"""Lightweight product catalog: search, filters, sorting, pagination, readiness."""

import io
import urllib.parse

from fastapi.testclient import TestClient
from PIL import Image
from sqlmodel import Session

from app.core.config import settings
from tests.utils.user import authentication_token_from_email
from tests.utils.utils import random_email


def _png(size: tuple[int, int] = (1200, 1200)) -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", size, (180, 150, 110)).save(buffer, format="PNG")
    return buffer.getvalue()


def _brand(client: TestClient, headers: dict[str, str], name: str = "Catalog Brand") -> str:
    response = client.post(
        f"{settings.API_V1_STR}/brands", headers=headers, json={"name": name}
    )
    assert response.status_code == 200
    return response.json()["id"]


def _product(
    client: TestClient,
    headers: dict[str, str],
    brand_id: str,
    name: str = "Aurora Ring",
    category: str = "ring",
    sku: str | None = None,
    price: str | None = None,
    currency: str = "IRT",
) -> dict:
    body: dict[str, object] = {"name": name, "category": category}
    if sku is not None:
        body["sku"] = sku
    if price is not None:
        body["price_amount"] = price
        body["price_currency"] = currency
    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/products", headers=headers, json=body
    )
    assert response.status_code == 200, response.text
    return response.json()


def _upload(client: TestClient, headers: dict[str, str], brand_id: str, product_id: str) -> None:
    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}/images",
        headers=headers,
        files=[("file", ("ring.png", _png(), "image/png"))],
    )
    assert response.status_code == 200, response.text


def _catalog(client: TestClient, headers: dict[str, str], brand_id: str, **params) -> dict:
    query = urllib.parse.urlencode({k: v for k, v in params.items() if v is not None})
    response = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/catalog?{query}",
        headers=headers,
    )
    assert response.status_code == 200, response.text
    return response.json()


def test_missing_image_and_ready_readiness(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    bare = _product(client, normal_user_token_headers, brand_id, name="Bare Ring")
    dressed = _product(client, normal_user_token_headers, brand_id, name="Dressed Ring")
    _upload(client, normal_user_token_headers, brand_id, dressed["id"])

    items = {item["name"]: item for item in _catalog(
        client, normal_user_token_headers, brand_id
    )["data"]}
    assert items["Bare Ring"]["readiness"] == "missing_image"
    assert items["Bare Ring"]["image_count"] == 0
    assert items["Dressed Ring"]["readiness"] == "ready"
    assert items["Dressed Ring"]["image_count"] == 1
    assert items["Dressed Ring"]["primary_image"]["id"]
    assert bare["status"] == "active"


def test_search_matches_name_sku_and_persian_variants(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    _product(
        client, normal_user_token_headers, brand_id, name="انگشتر یاقوت", sku="ZN-001"
    )
    _product(client, normal_user_token_headers, brand_id, name="Aurora Ring", sku="ZN-۰۰۲")

    # Persian name search.
    assert _catalog(client, normal_user_token_headers, brand_id, q="یاقوت")["count"] == 1
    # Arabic ya variant still matches stored Persian yeh.
    assert _catalog(client, normal_user_token_headers, brand_id, q="اقوت")["count"] == 1
    # SKU case-insensitive with Persian digits in stored value.
    assert _catalog(client, normal_user_token_headers, brand_id, q="zn-002")["count"] == 1
    assert _catalog(client, normal_user_token_headers, brand_id, q="ZN-001")["count"] == 1
    # No dead end: unmatched query returns zero rows with valid envelope.
    empty = _catalog(client, normal_user_token_headers, brand_id, q="nonexistent")
    assert empty["count"] == 0 and empty["data"] == []


def test_filters_category_status_and_readiness(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    ring = _product(client, normal_user_token_headers, brand_id, name="Ring A")
    _product(client, normal_user_token_headers, brand_id, name="Necklace A", category="necklace")
    _upload(client, normal_user_token_headers, brand_id, ring["id"])

    assert _catalog(client, normal_user_token_headers, brand_id, category="necklace")["count"] == 1
    assert _catalog(client, normal_user_token_headers, brand_id, readiness="ready")["count"] == 1
    assert _catalog(client, normal_user_token_headers, brand_id, readiness="missing_image")["count"] == 1

    client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{ring['id']}/archive",
        headers=normal_user_token_headers,
    )
    assert _catalog(client, normal_user_token_headers, brand_id)["count"] == 1
    archived = _catalog(client, normal_user_token_headers, brand_id, status="archived")
    assert archived["count"] == 1 and archived["data"][0]["status"] == "archived"
    assert _catalog(client, normal_user_token_headers, brand_id, status="all")["count"] == 2


def test_sorting_name_and_numeric_price(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    _product(client, normal_user_token_headers, brand_id, name="Banana", price="1250000")
    _product(client, normal_user_token_headers, brand_id, name="Apple", price="25000")
    _product(client, normal_user_token_headers, brand_id, name="Cherry", price=None)

    names = [
        item["name"]
        for item in _catalog(client, normal_user_token_headers, brand_id, sort="name_asc")["data"]
    ]
    assert names == ["Apple", "Banana", "Cherry"]

    # Numeric, not lexicographic: 25000 < 1250000 despite "1250000" < "25000" as text.
    prices = [
        item["price_amount"]
        for item in _catalog(client, normal_user_token_headers, brand_id, sort="price_asc")["data"]
    ]
    assert prices == ["25000", "1250000", None]

    prices_desc = [
        item["price_amount"]
        for item in _catalog(client, normal_user_token_headers, brand_id, sort="price_desc")["data"]
    ]
    assert prices_desc == ["1250000", "25000", None]


def test_pagination_and_page_size(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    for index in range(5):
        _product(client, normal_user_token_headers, brand_id, name=f"Piece {index:02d}")

    page_one = _catalog(client, normal_user_token_headers, brand_id, page=1, page_size=2)
    assert page_one["count"] == 5 and len(page_one["data"]) == 2
    page_two = _catalog(client, normal_user_token_headers, brand_id, page=3, page_size=2)
    assert len(page_two["data"]) == 1
    beyond = _catalog(client, normal_user_token_headers, brand_id, page=4, page_size=2)
    assert beyond["data"] == [] and beyond["count"] == 5


def test_readiness_precedence_after_generation(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    """A completed generation with manual review pending outranks 'ready'."""
    brand_id = _brand(client, normal_user_token_headers, "Precedence Brand")
    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/imports",
        headers=normal_user_token_headers,
        files=[("files", ("hero.png", _png((900, 900)), "image/png"))],
    )
    profile = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/imports/{response.json()['id']}/analyze",
        headers=normal_user_token_headers,
    ).json()
    client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/profile/{profile['id']}/activate",
        headers=normal_user_token_headers,
    )
    product = _product(client, normal_user_token_headers, brand_id, name="Review Piece")
    _upload(client, normal_user_token_headers, brand_id, product["id"])
    generation = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations",
        headers=normal_user_token_headers,
        json={"product_id": product["id"], "mode": "studio"},
    )
    assert generation.status_code == 200, generation.text
    items = _catalog(client, normal_user_token_headers, brand_id)["data"]
    assert items[0]["readiness"] == "review_required"


def test_restore_archived_product(
    client: TestClient,
    normal_user_token_headers: dict[str, str],
    db: Session,  # noqa: ARG001
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    product = _product(client, normal_user_token_headers, brand_id, name="Restore Me")
    _upload(client, normal_user_token_headers, brand_id, product["id"])
    client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product['id']}/archive",
        headers=normal_user_token_headers,
    )
    restored = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product['id']}/restore",
        headers=normal_user_token_headers,
    )
    assert restored.status_code == 200
    assert restored.json()["status"] == "active"
    # Restored products keep their photographs and reappear as ready.
    data = _catalog(client, normal_user_token_headers, brand_id)
    assert data["count"] == 1 and data["data"][0]["readiness"] == "ready"


def test_catalog_is_brand_scoped(
    client: TestClient,
    db: Session,
    normal_user_token_headers: dict[str, str],
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    _product(client, normal_user_token_headers, brand_id, name="Private Piece")
    # A non-member gets 404 on the brand-scoped catalog.
    outsider_headers = authentication_token_from_email(
        client=client, email=random_email(), db=db
    )
    response = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/catalog",
        headers=outsider_headers,
    )
    assert response.status_code == 404


def test_invalid_query_params_rejected(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    response = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/catalog?sort=bogus",
        headers=normal_user_token_headers,
    )
    assert response.status_code == 422
    response = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/catalog?readiness=bogus",
        headers=normal_user_token_headers,
    )
    assert response.status_code == 422
    response = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/catalog?status=bogus",
        headers=normal_user_token_headers,
    )
    assert response.status_code == 422
