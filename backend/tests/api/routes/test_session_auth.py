from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient
from sqlmodel import Session, select

from app.core import session as session_core
from app.core.config import settings
from app.main import app
from app.models import User, UserSession


def _login(client: TestClient, email: str, password: str):
    return client.post(
        f"{settings.API_V1_STR}/login/access-token",
        data={"username": email, "password": password},
    )


def test_login_sets_httponly_cookie_and_returns_user(client: TestClient) -> None:
    r = _login(
        client,
        settings.FIRST_SUPERUSER,
        settings.FIRST_SUPERUSER_PASSWORD,
    )
    assert r.status_code == 200
    body = r.json()
    assert body["email"] == settings.FIRST_SUPERUSER
    assert "access_token" not in body
    set_cookie = r.headers["set-cookie"]
    assert "httponly" in set_cookie.lower()
    assert "samesite=lax" in set_cookie.lower()
    assert "zarnegar_session=" in set_cookie
    assert client.cookies.get("zarnegar_session")


def test_me_without_cookie_is_unauthorized() -> None:
    fresh = TestClient(app)
    r = fresh.get(f"{settings.API_V1_STR}/users/me")
    assert r.status_code == 401


def test_expired_session_is_unauthorized(db: Session) -> None:
    user = db.exec(
        select(User).where(User.email == settings.FIRST_SUPERUSER)
    ).one()
    raw, digest = session_core.new_session_token()
    db.add(
        UserSession(
            token_digest=digest,
            csrf_token="csrf",
            user_id=user.id,
            created_at=datetime.now(UTC) - timedelta(hours=13),
            last_seen_at=datetime.now(UTC) - timedelta(minutes=1),
            expires_at=datetime.now(UTC) - timedelta(hours=1),
        )
    )
    db.commit()
    fresh = TestClient(app)
    r = fresh.get(
        f"{settings.API_V1_STR}/users/me", cookies={"zarnegar_session": raw}
    )
    assert r.status_code == 401


def test_idle_session_is_unauthorized(db: Session) -> None:
    user = db.exec(
        select(User).where(User.email == settings.FIRST_SUPERUSER)
    ).one()
    raw, digest = session_core.new_session_token()
    idle_ago = datetime.now(UTC) - timedelta(
        minutes=settings.SESSION_IDLE_MINUTES + 5
    )
    db.add(
        UserSession(
            token_digest=digest,
            csrf_token="csrf",
            user_id=user.id,
            created_at=idle_ago,
            last_seen_at=idle_ago,
            expires_at=datetime.now(UTC) + timedelta(hours=1),
        )
    )
    db.commit()
    fresh = TestClient(app)
    r = fresh.get(
        f"{settings.API_V1_STR}/users/me", cookies={"zarnegar_session": raw}
    )
    assert r.status_code == 401


def test_logout_revokes_session_server_side(client: TestClient) -> None:
    r = _login(
        client,
        settings.FIRST_SUPERUSER,
        settings.FIRST_SUPERUSER_PASSWORD,
    )
    assert r.status_code == 200
    me = client.get(f"{settings.API_V1_STR}/users/me")
    assert me.status_code == 200

    out = client.post(f"{settings.API_V1_STR}/login/logout")
    assert out.status_code == 200

    after = client.get(f"{settings.API_V1_STR}/users/me")
    assert after.status_code == 401


def test_cross_origin_mutation_rejected(client: TestClient) -> None:
    r = client.post(
        f"{settings.API_V1_STR}/login/access-token",
        data={
            "username": settings.FIRST_SUPERUSER,
            "password": settings.FIRST_SUPERUSER_PASSWORD,
        },
        headers={"Origin": "https://evil.example"},
    )
    assert r.status_code == 403


def test_same_origin_mutation_allowed(client: TestClient) -> None:
    r = client.post(
        f"{settings.API_V1_STR}/login/access-token",
        data={
            "username": settings.FIRST_SUPERUSER,
            "password": settings.FIRST_SUPERUSER_PASSWORD,
        },
        headers={"Origin": "http://localhost:5173"},
    )
    assert r.status_code == 200


def test_inactive_user_session_rejected(db: Session) -> None:
    fresh = TestClient(app)
    r = _login(
        fresh,
        settings.FIRST_SUPERUSER,
        settings.FIRST_SUPERUSER_PASSWORD,
    )
    assert r.status_code == 200
    user = db.exec(
        select(User).where(User.email == settings.FIRST_SUPERUSER)
    ).one()
    user.is_active = False
    db.add(user)
    db.commit()
    try:
        after = fresh.get(f"{settings.API_V1_STR}/users/me")
        assert after.status_code == 400
    finally:
        user.is_active = True
        db.add(user)
        db.commit()
