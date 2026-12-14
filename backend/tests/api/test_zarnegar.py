from fastapi.testclient import TestClient

from app.core.config import settings
from tests.api.test_generations import (
    _activate_profile,
    _brand,
    _generate,
    _product,
    _seed_requests,
)


def test_credits_display_accounts_for_in_flight(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers, name="Credits Brand")
    _activate_profile(client, normal_user_token_headers, brand_id)
    product_id = _product(client, normal_user_token_headers, brand_id)
    generation = _generate(client, normal_user_token_headers, brand_id, product_id)
    _seed_requests(
        brand_id, product_id, generation["brand_profile_id"], ["queued"]
    )

    response = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/credits",
        headers=normal_user_token_headers,
    )
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["starting_units"] == 100
    assert data["used_units"] == 1
    assert data["available_units"] == 98
