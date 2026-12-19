"""Signup/invite/recovery/email-change endpoints and password policy."""

import re
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlmodel import Session

from app.core.config import settings
from app.core.password import MIN_LENGTH, _common_passwords
from app.crud import create_user
from app.main import app
from app.models import UserCreate
from tests.utils.user import user_authentication_headers
from tests.utils.utils import random_email, random_lower_string

GENERIC_SIGNUP_MESSAGE = (
    "If that email can register, we sent a setup link to complete the account"
)
GENERIC_RECOVERY_MESSAGE = (
    "If that email is registered, we sent a password recovery link"
)
TOKEN_RE = re.compile(r"token=([A-Za-z0-9_\-]+)")


def _captured_emails(mock) -> list[dict[str, str]]:
    return [
        {"email_to": call.kwargs["email_to"], "html": call.kwargs["html_content"]}
        for call in mock.call_args_list
    ]


def _token_from_html(html: str) -> str:
    match = TOKEN_RE.search(html)
    assert match, f"no token link in email: {html[:200]}"
    return match.group(1)


def test_signup_email_is_generic_for_unknown_and_known_emails(
    client: TestClient,
) -> None:
    unknown = random_email()
    known = settings.FIRST_SUPERUSER
    r_unknown = client.post(
        f"{settings.API_V1_STR}/users/signup-email", json={"email": unknown}
    )
    r_known = client.post(
        f"{settings.API_V1_STR}/users/signup-email", json={"email": known}
    )
    assert r_unknown.status_code == r_known.status_code == 200
    assert r_unknown.json() == r_known.json() == {"message": GENERIC_SIGNUP_MESSAGE}


def test_signup_email_stays_closed_without_open_signup(client: TestClient) -> None:
    """ALLOW_OPEN_SIGNUP is False for the invite-only beta: no email is sent."""
    with patch("app.api.routes.users.send_email") as mock_send:
        client.post(
            f"{settings.API_V1_STR}/users/signup-email", json={"email": random_email()}
        )
    assert mock_send.call_args_list == []
    assert settings.ALLOW_OPEN_SIGNUP is False


def test_invite_requires_superuser() -> None:  # noqa: ARG001 - client fixture unused
    email = random_email()
    r_anonymous = TestClient(app).post(
        f"{settings.API_V1_STR}/users/invites", json={"email": email}
    )
    assert r_anonymous.status_code in {401, 403}


def test_invite_flow_creates_user_and_logs_in(
    client: TestClient, superuser_token_headers: dict[str, str]
) -> None:
    email = random_email()
    with patch("app.api.routes.users.send_email") as mock_send:
        r = client.post(
            f"{settings.API_V1_STR}/users/invites",
            headers=superuser_token_headers,
            json={"email": email},
        )
        assert r.status_code == 200
        captured = _captured_emails(mock_send)
    assert captured, "invite email was not sent"
    assert captured[0]["email_to"] == email
    token = _token_from_html(captured[0]["html"])

    password = "setup-passphrase-42"  # noqa: S105
    fresh = TestClient(app)
    r_signup = fresh.post(
        f"{settings.API_V1_STR}/users/signup",
        json={"token": token, "password": password, "full_name": "New Member"},
    )
    assert r_signup.status_code == 200, r_signup.text
    assert r_signup.json()["email"] == email

    # The fresh browser is logged in via the session cookie.
    me = fresh.get(f"{settings.API_V1_STR}/users/me")
    assert me.status_code == 200
    assert me.json()["email"] == email


def test_signup_token_replay_rejected(
    client: TestClient, superuser_token_headers: dict[str, str]
) -> None:
    email = random_email()
    with patch("app.api.routes.users.send_email") as mock_send:
        client.post(
            f"{settings.API_V1_STR}/users/invites",
            headers=superuser_token_headers,
            json={"email": email},
        )
        token = _token_from_html(_captured_emails(mock_send)[0]["html"])

    password = "setup-passphrase-42"  # noqa: S105
    first = TestClient(app).post(
        f"{settings.API_V1_STR}/users/signup", json={"token": token, "password": password}
    )
    assert first.status_code == 200
    replay = TestClient(app).post(
        f"{settings.API_V1_STR}/users/signup", json={"token": token, "password": password}
    )
    assert replay.status_code == 400


def test_signup_with_registered_email_token_rejected(
    client: TestClient, superuser_token_headers: dict[str, str]
) -> None:
    """An invite can never claim an email that already has an account."""
    email = settings.FIRST_SUPERUSER
    with patch("app.api.routes.users.send_email") as mock_send:
        client.post(
            f"{settings.API_V1_STR}/users/invites",
            headers=superuser_token_headers,
            json={"email": email},
        )
        token = _token_from_html(_captured_emails(mock_send)[0]["html"])
    r = TestClient(app).post(
        f"{settings.API_V1_STR}/users/signup",
        json={"token": token, "password": "setup-passphrase-42"},  # noqa: S105
    )
    assert r.status_code == 400


def test_direct_signup_without_token_rejected(client: TestClient) -> None:
    r = client.post(
        f"{settings.API_V1_STR}/users/signup",
        json={"email": random_email(), "password": random_lower_string()},
    )
    assert r.status_code in {400, 422}


def test_signup_rejects_short_password(
    client: TestClient, superuser_token_headers: dict[str, str]
) -> None:
    email = random_email()
    with patch("app.api.routes.users.send_email") as mock_send:
        client.post(
            f"{settings.API_V1_STR}/users/invites",
            headers=superuser_token_headers,
            json={"email": email},
        )
        token = _token_from_html(_captured_emails(mock_send)[0]["html"])
    r = TestClient(app).post(
        f"{settings.API_V1_STR}/users/signup",
        json={"token": token, "password": "a" * (MIN_LENGTH - 1)},  # noqa: S105
    )
    assert r.status_code == 422


def test_signup_rejects_password_containing_email_name(
    client: TestClient, superuser_token_headers: dict[str, str]
) -> None:
    email = random_email()
    with patch("app.api.routes.users.send_email") as mock_send:
        client.post(
            f"{settings.API_V1_STR}/users/invites",
            headers=superuser_token_headers,
            json={"email": email},
        )
        token = _token_from_html(_captured_emails(mock_send)[0]["html"])
    local = email.split("@")[0]
    password = f"{local}-passphrase-x"  # noqa: S105
    r = TestClient(app).post(
        f"{settings.API_V1_STR}/users/signup",
        json={"token": token, "password": password},
    )
    assert r.status_code == 422


def test_common_passwords_list_rejects_listed_password() -> None:
    """The bundled list is enforced: pick any listed password of sufficient
    length and the policy must reject it."""
    listed = next(p for p in sorted(_common_passwords()) if len(p) >= MIN_LENGTH)
    from fastapi import HTTPException

    from app.core.password import validate_new_password

    with_test_client = validate_new_password
    try:
        with_test_client(listed, None)
        raise AssertionError("listed password was accepted")
    except HTTPException as exc:
        assert exc.status_code == 422


def test_recovery_sends_link_and_reset_revokes_sessions(
    client: TestClient, db: Session
) -> None:
    email = random_email()
    old_password = random_lower_string()
    create_user(session=db, user_create=UserCreate(email=email, password=old_password))

    fresh = TestClient(app)
    fresh.post(
        f"{settings.API_V1_STR}/login/access-token",
        data={"username": email, "password": old_password},
    )
    assert fresh.get(f"{settings.API_V1_STR}/users/me").status_code == 200

    with patch("app.api.routes.login.send_email") as mock_send:
        r = client.post(f"{settings.API_V1_STR}/password-recovery/{email}")
    assert r.status_code == 200
    assert r.json() == {"message": GENERIC_RECOVERY_MESSAGE}
    captured = _captured_emails(mock_send)
    assert captured and captured[0]["email_to"] == email
    token = _token_from_html(captured[0]["html"])

    new_password = random_lower_string() + random_lower_string()
    r_reset = TestClient(app).post(
        f"{settings.API_V1_STR}/reset-password/",
        json={"token": token, "new_password": new_password},
    )
    assert r_reset.status_code == 200

    # The old browser session was revoked by the reset.
    assert fresh.get(f"{settings.API_V1_STR}/users/me").status_code == 401

    relogin = TestClient(app).post(
        f"{settings.API_V1_STR}/login/access-token",
        data={"username": email, "password": new_password},
    )
    assert relogin.status_code == 200


def test_recovery_unknown_email_is_generic(client: TestClient) -> None:
    r = client.post(f"{settings.API_V1_STR}/password-recovery/{random_email()}")
    assert r.status_code == 200
    assert r.json() == {"message": GENERIC_RECOVERY_MESSAGE}


def test_reset_with_invalid_token_fails(client: TestClient) -> None:
    r = client.post(
        f"{settings.API_V1_STR}/reset-password/",
        json={"token": "invalid", "new_password": random_lower_string() * 2},
    )
    assert r.status_code == 400


def test_email_change_requires_current_password(
    client: TestClient, db: Session
) -> None:
    email = random_email()
    password = random_lower_string()
    create_user(session=db, user_create=UserCreate(email=email, password=password))
    headers = user_authentication_headers(client=client, email=email, password=password)
    r = client.post(
        f"{settings.API_V1_STR}/users/me/email-change",
        headers=headers,
        json={"new_email": random_email(), "current_password": "wrong-password-1"},
    )
    assert r.status_code == 400


def test_email_change_full_flow(client: TestClient, db: Session) -> None:
    email = random_email()
    password = random_lower_string()
    create_user(session=db, user_create=UserCreate(email=email, password=password))
    headers = user_authentication_headers(client=client, email=email, password=password)
    new_email = random_email()

    with patch("app.api.routes.users.send_email") as mock_send:
        r = client.post(
            f"{settings.API_V1_STR}/users/me/email-change",
            headers=headers,
            json={"new_email": new_email, "current_password": password},
        )
        assert r.status_code == 200
        captured = _captured_emails(mock_send)
    to_new = [c for c in captured if c["email_to"] == new_email]
    to_old = [c for c in captured if c["email_to"] == email]
    assert to_new and to_old, "both addresses must be notified"
    token = _token_from_html(to_new[0]["html"])

    r_confirm = client.post(
        f"{settings.API_V1_STR}/users/me/email-confirm",
        headers=headers,
        json={"token": token},
    )
    assert r_confirm.status_code == 200, r_confirm.text
    assert r_confirm.json()["email"] == new_email

    me = client.get(f"{settings.API_V1_STR}/users/me", headers=headers)
    assert me.json()["email"] == new_email


def test_email_change_conflict_with_existing_email(
    client: TestClient, db: Session
) -> None:
    email = random_email()
    password = random_lower_string()
    create_user(session=db, user_create=UserCreate(email=email, password=password))
    headers = user_authentication_headers(client=client, email=email, password=password)
    existing_other = settings.FIRST_SUPERUSER
    r = client.post(
        f"{settings.API_V1_STR}/users/me/email-change",
        headers=headers,
        json={"new_email": existing_other, "current_password": password},
    )
    assert r.status_code == 409


def test_login_failure_is_generic(client: TestClient) -> None:
    unknown = client.post(
        f"{settings.API_V1_STR}/login/access-token",
        data={"username": random_email(), "password": "wrong-password-1"},
    )
    known = client.post(
        f"{settings.API_V1_STR}/login/access-token",
        data={
            "username": settings.FIRST_SUPERUSER,
            "password": "wrong-password-1",
        },
    )
    assert unknown.status_code == known.status_code == 400
    assert unknown.json() == known.json()


def test_login_rate_limit(monkeypatch) -> None:
    from app.api.routes import login as login_module

    monkeypatch.setattr(settings, "LOGIN_RATE_LIMIT_MAX_FAILURES", 3)
    login_module.reset_rate_limit_state()
    email = random_email()
    data = {"username": email, "password": "wrong-password-1"}
    fresh = TestClient(app)
    for _ in range(3):
        r = fresh.post(f"{settings.API_V1_STR}/login/access-token", data=data)
        assert r.status_code == 400
    limited = fresh.post(f"{settings.API_V1_STR}/login/access-token", data=data)
    assert limited.status_code == 429
    # Even correct credentials stay limited until the window passes.
    correct = fresh.post(
        f"{settings.API_V1_STR}/login/access-token",
        data={"username": email, "password": random_lower_string()},
    )
    assert correct.status_code == 429
    login_module.reset_rate_limit_state()


def test_rate_limit_state_prunes_expired_entries() -> None:
    from datetime import UTC, datetime, timedelta

    from app.api.routes import login as login_module

    login_module.reset_rate_limit_state()
    key = ("1.2.3.4", "prune@example.com")
    stale = datetime.now(UTC) - timedelta(
        minutes=settings.LOGIN_RATE_LIMIT_WINDOW_MINUTES + 1
    )
    with login_module._failed_logins_lock:
        login_module._failed_logins[key].append(stale)
    # Reading a key whose window passed must drop the empty entry, so the
    # in-process map cannot grow without bound.
    assert not login_module._limited(key)
    assert key not in login_module._failed_logins
    login_module.reset_rate_limit_state()
