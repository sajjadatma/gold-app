"""Product registration: automatic SKU, uniqueness, idempotency, weights."""

from fastapi.testclient import TestClient

from app.core.config import settings


def _brand(client: TestClient, headers: dict[str, str]) -> str:
    response = client.post(
        f"{settings.API_V1_STR}/brands", headers=headers, json={"name": "Reg Brand"}
    )
    assert response.status_code == 200
    return response.json()["id"]


def _create(client: TestClient, headers: dict[str, str], brand_id: str, **fields) -> object:
    body = {"name": "Aurora Ring", "category": "ring", **fields}
    return client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/products", headers=headers, json=body
    )


def test_automatic_sku_is_unique_within_brand(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    first = _create(client, normal_user_token_headers, brand_id)
    second = _create(client, normal_user_token_headers, brand_id, name="Second Ring")
    assert first.status_code == 200 and second.status_code == 200
    first_sku = first.json()["sku"]
    second_sku = second.json()["sku"]
    assert first_sku and second_sku
    assert first_sku.startswith("ZN-") and second_sku.startswith("ZN-")
    assert first_sku != second_sku


def test_custom_sku_is_kept(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    response = _create(client, normal_user_token_headers, brand_id, sku="GOLD-77")
    assert response.status_code == 200
    assert response.json()["sku"] == "GOLD-77"


def test_duplicate_sku_conflicts_within_brand(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    assert _create(client, normal_user_token_headers, brand_id, sku="DUP-1").status_code == 200
    conflict = _create(
        client, normal_user_token_headers, brand_id, name="Other", sku="dup-1"
    )
    assert conflict.status_code == 409
    # Persian-digit variant of the same SKU is still the same SKU.
    persian = _create(
        client, normal_user_token_headers, brand_id, name="Persian SKU", sku="dup-۱"
    )
    assert persian.status_code == 409


def test_duplicate_sku_allowed_across_brands(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    first_brand = _brand(client, normal_user_token_headers)
    second_brand = _brand(client, normal_user_token_headers)
    assert (
        _create(client, normal_user_token_headers, first_brand, sku="SHARED-1").status_code
        == 200
    )
    assert (
        _create(client, normal_user_token_headers, second_brand, sku="SHARED-1").status_code
        == 200
    )


def test_duplicate_sku_conflicts_with_archived_product(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    created = _create(client, normal_user_token_headers, brand_id, sku="ARCH-1")
    assert created.status_code == 200
    client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{created.json()['id']}/archive",
        headers=normal_user_token_headers,
    )
    conflict = _create(client, normal_user_token_headers, brand_id, sku="ARCH-1")
    assert conflict.status_code == 409


def test_idempotent_creation_retries_return_same_product(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    request_id = "3f2c9d61-8b4e-4c2a-9f11-7d5a2c8e4b01"
    first = _create(
        client, normal_user_token_headers, brand_id, creation_request_id=request_id
    )
    assert first.status_code == 200
    first_id = first.json()["id"]

    # A lost response retried with the same request identity and payload
    # returns the original product instead of creating a duplicate.
    retry = _create(
        client, normal_user_token_headers, brand_id, creation_request_id=request_id
    )
    assert retry.status_code == 200
    assert retry.json()["id"] == first_id

    # Same request identity with different data is rejected.
    changed = _create(
        client,
        normal_user_token_headers,
        brand_id,
        name="Different Ring",
        creation_request_id=request_id,
    )
    assert changed.status_code == 409

    # No request identity: separate products, allowed.
    plain = _create(client, normal_user_token_headers, brand_id, name="Third")
    assert plain.status_code == 200
    assert plain.json()["id"] != first_id


def test_weight_validation(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    valid = _create(
        client, normal_user_token_headers, brand_id, weight_grams="۱۲.۴۵"
    )
    assert valid.status_code == 200
    assert valid.json()["weight_grams"] == "12.45"

    # Three decimals allowed.
    precise = _create(
        client, normal_user_token_headers, brand_id, name="Precise", weight_grams="3.125"
    )
    assert precise.status_code == 200

    for bad in ("-5", "abc", "1.2345", "0", "1000000"):
        response = _create(
            client,
            normal_user_token_headers,
            brand_id,
            name=f"Bad {bad}",
            weight_grams=bad,
        )
        assert response.status_code == 422, bad

    # Clearing the weight via PATCH.
    product_id = valid.json()["id"]
    cleared = client.patch(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}",
        headers=normal_user_token_headers,
        json={"weight_grams": None},
    )
    assert cleared.status_code == 200
    assert cleared.json()["weight_grams"] is None


def test_patch_updates_normalized_sku(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    created = _create(client, normal_user_token_headers, brand_id)
    product_id = created.json()["id"]
    patched = client.patch(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}",
        headers=normal_user_token_headers,
        json={"sku": "ZN-۰۰۰۱۲۳"},
    )
    assert patched.status_code == 200
    assert patched.json()["sku"] == "ZN-۰۰۰۱۲۳"
    # A Latin-digit variant now conflicts (same normalized value).
    conflict = _create(
        client, normal_user_token_headers, brand_id, name="Variant", sku="ZN-000123"
    )
    assert conflict.status_code == 409
    # Explicit null name stays rejected.
    null_name = client.patch(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}",
        headers=normal_user_token_headers,
        json={"name": None},
    )
    assert null_name.status_code == 422


def test_financial_create_read_update_and_clear(client: TestClient, normal_user_token_headers: dict[str, str]) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    created = _create(client, normal_user_token_headers, brand_id, weight_grams="۳٫۲۷۵", manufacturing_fee_type="per_gram", manufacturing_fee_amount="۱۲۰۰", tax_type="percentage", tax_amount="۰", price_currency="IRT")
    assert created.status_code == 200, created.text
    data = created.json()
    assert data["weight_grams"] == "3.275"
    assert data["manufacturing_fee_type"] == "per_gram"
    assert float(data["manufacturing_fee_amount"]) == 1200
    assert float(data["tax_amount"]) == 0
    url = f"{settings.API_V1_STR}/brands/{brand_id}/products/{data['id']}"
    updated = client.patch(url, headers=normal_user_token_headers, json={"tax_type": "fixed", "tax_amount": "50"})
    assert updated.status_code == 200, updated.text
    assert updated.json()["tax_type"] == "fixed"
    cleared = client.patch(url, headers=normal_user_token_headers, json={"manufacturing_fee_type": None, "manufacturing_fee_amount": None, "tax_type": None, "tax_amount": None})
    assert cleared.status_code == 200, cleared.text
    assert cleared.json()["tax_amount"] is None
    invalid = client.patch(url, headers=normal_user_token_headers, json={"tax_type": "percentage", "tax_amount": "101"})
    assert invalid.status_code == 422
