"""Brand content_language: the language AI-generated content is written in.

Independent from each viewer's UI language.
"""

from fastapi.testclient import TestClient
from sqlmodel import Session

from app.core.config import settings
from tests.utils.utils import random_lower_string


def _create_brand(client: TestClient, superuser_token_headers: dict[str, str]) -> str:
    response = client.post(
        f"{settings.API_V1_STR}/brands",
        headers=superuser_token_headers,
        json={"name": "LangBrand " + random_lower_string()},
    )
    assert response.status_code == 200
    return response.json()["id"]


def test_new_brand_defaults_to_persian_content(
    client: TestClient, superuser_token_headers: dict[str, str]
) -> None:
    brand_id = _create_brand(client, superuser_token_headers)
    response = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}",
        headers=superuser_token_headers,
    )
    assert response.status_code == 200
    assert response.json()["content_language"] == "fa"


def test_owner_updates_content_language(
    client: TestClient, superuser_token_headers: dict[str, str]
) -> None:
    brand_id = _create_brand(client, superuser_token_headers)
    response = client.patch(
        f"{settings.API_V1_STR}/brands/{brand_id}",
        headers=superuser_token_headers,
        json={"content_language": "en"},
    )
    assert response.status_code == 200
    assert response.json()["content_language"] == "en"


def test_content_language_rejects_invalid_value(
    client: TestClient, superuser_token_headers: dict[str, str]
) -> None:
    brand_id = _create_brand(client, superuser_token_headers)
    response = client.patch(
        f"{settings.API_V1_STR}/brands/{brand_id}",
        headers=superuser_token_headers,
        json={"content_language": "de"},
    )
    assert response.status_code == 422


def test_non_member_cannot_update_content_language(
    client: TestClient,
    superuser_token_headers: dict[str, str],
    normal_user_token_headers: dict[str, str],
    db: Session,
) -> None:  # noqa: ARG001
    response = client.post(
        f"{settings.API_V1_STR}/brands",
        headers=normal_user_token_headers,
        json={"name": "OtherBrand " + random_lower_string()},
    )
    other_brand_id = response.json()["id"]
    # superuser is not a member of the normal user's brand
    response = client.patch(
        f"{settings.API_V1_STR}/brands/{other_brand_id}",
        headers=superuser_token_headers,
        json={"content_language": "en"},
    )
    assert response.status_code in (403, 404)
