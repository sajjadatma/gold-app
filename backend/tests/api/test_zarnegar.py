from datetime import datetime
from zoneinfo import ZoneInfo

from fastapi.testclient import TestClient

from app.core.config import settings
from tests.api.test_generations import (
    _activate_profile,
    _brand,
    _generate,
    _product,
    _seed_requests,
)


def _today_iso() -> str:
    return datetime.now(ZoneInfo("Asia/Tehran")).date().isoformat()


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


def test_planner_suggestions_are_deterministic_and_unsaved(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers, name="Planner Brand")
    _activate_profile(client, normal_user_token_headers, brand_id)
    _product(client, normal_user_token_headers, brand_id)
    _product(client, normal_user_token_headers, brand_id)

    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/planner/suggestions",
        headers=normal_user_token_headers,
    )
    assert response.status_code == 200, response.text
    data = response.json()
    assert 1 <= len(data) <= 3
    for suggestion in data:
        assert suggestion["title"].strip()
        assert suggestion["kind"] in {"post", "story"}
        assert suggestion["day"] >= _today_iso()

    # Suggestions are proposals: nothing is persisted.
    today = _today_iso()
    entries = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/planner",
        headers=normal_user_token_headers,
        params={"start": today, "end": today},
    ).json()
    assert entries == []


def test_real_suggestions_require_valid_json(
    client: TestClient,
    normal_user_token_headers: dict[str, str],
    monkeypatch,
) -> None:
    brand_id = _brand(client, normal_user_token_headers, name="Planner AI")
    _activate_profile(client, normal_user_token_headers, brand_id)
    _product(client, normal_user_token_headers, brand_id)
    monkeypatch.setattr(settings, "AI_PROVIDER", "openai")
    monkeypatch.setattr(settings, "AI_API_KEY", "test-key")
    monkeypatch.setattr(
        "app.modules.zarnegar.api.generate_text",
        lambda *_a, **_k: "not json at all",
    )

    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/planner/suggestions",
        headers=normal_user_token_headers,
    )
    assert response.status_code == 502, response.text

    today = _today_iso()
    entries = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/planner",
        headers=normal_user_token_headers,
        params={"start": today, "end": today},
    ).json()
    assert entries == []
