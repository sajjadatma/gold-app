import random
import string

from fastapi.testclient import TestClient

from app.core.config import settings


def random_lower_string() -> str:
    return "".join(random.choices(string.ascii_lowercase, k=32))


def random_email() -> str:
    return f"{random_lower_string()}@{random_lower_string()}.com"


def session_cookie_headers(client: TestClient) -> dict[str, str]:
    """Return per-request headers carrying the client's current session.

    The raw session token is read from the client's cookie jar after a
    login; requests can then present a specific identity independently of
    the jar's last login.
    """
    raw = client.cookies.get("zarnegar_session")
    if not raw:
        raise AssertionError("client has no session cookie; log in first")
    return {"Cookie": f"zarnegar_session={raw}"}


def get_superuser_token_headers(client: TestClient) -> dict[str, str]:
    """Log the superuser in and return per-request cookie headers."""
    login_data = {
        "username": settings.FIRST_SUPERUSER,
        "password": settings.FIRST_SUPERUSER_PASSWORD,
    }
    r = client.post(f"{settings.API_V1_STR}/login/access-token", data=login_data)
    assert r.status_code == 200, r.text
    return session_cookie_headers(client)
