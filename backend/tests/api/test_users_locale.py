"""Per-user locale profile: language / calendar / digits."""

from fastapi.testclient import TestClient
from sqlmodel import Session

from app import crud
from app.core.config import settings
from app.models import UserCreate
from tests.utils.utils import random_email


def test_me_returns_persian_defaults(
    client: TestClient, superuser_token_headers: dict[str, str]
) -> None:
    response = client.get(
        f"{settings.API_V1_STR}/users/me", headers=superuser_token_headers
    )
    assert response.status_code == 200
    data = response.json()
    assert data["language"] == "fa"
    assert data["calendar"] == "jalali"
    assert data["digits"] == "persian"


def test_me_update_persists_locale(
    client: TestClient, superuser_token_headers: dict[str, str]
) -> None:
    response = client.patch(
        f"{settings.API_V1_STR}/users/me",
        headers=superuser_token_headers,
        json={"language": "en", "calendar": "gregorian", "digits": "latin"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["language"] == "en"
    assert data["calendar"] == "gregorian"
    assert data["digits"] == "latin"

    # Independent field: other locale fields stay as set above.
    response = client.patch(
        f"{settings.API_V1_STR}/users/me",
        headers=superuser_token_headers,
        json={"calendar": "jalali"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["language"] == "en"
    assert data["calendar"] == "jalali"
    assert data["digits"] == "latin"

    # Restore defaults so other tests are unaffected.
    client.patch(
        f"{settings.API_V1_STR}/users/me",
        headers=superuser_token_headers,
        json={"language": "fa", "calendar": "jalali", "digits": "persian"},
    )


def test_me_update_rejects_invalid_language(
    client: TestClient, superuser_token_headers: dict[str, str]
) -> None:
    response = client.patch(
        f"{settings.API_V1_STR}/users/me",
        headers=superuser_token_headers,
        json={"language": "fr"},
    )
    assert response.status_code == 422


def test_me_update_rejects_invalid_calendar(
    client: TestClient, superuser_token_headers: dict[str, str]
) -> None:
    response = client.patch(
        f"{settings.API_V1_STR}/users/me",
        headers=superuser_token_headers,
        json={"calendar": "persian"},
    )
    assert response.status_code == 422


def test_new_user_gets_locale_defaults(
    client: TestClient,  # noqa: ARG001
    db: Session,
) -> None:
    email = random_email()
    password = "locale-default-passphrase-1"
    user = crud.create_user(
        session=db, user_create=UserCreate(email=email, password=password)
    )
    assert user.language == "fa"
    assert user.calendar == "jalali"
    assert user.digits == "persian"
