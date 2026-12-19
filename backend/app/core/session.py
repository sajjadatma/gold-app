"""Server-side browser sessions carried in HttpOnly cookies.

The cookie holds only a random token; the database stores its SHA-256 digest.
Sessions expire on an absolute timeout and an idle (inactivity) timeout, both
enforced here from the session row, and can be revoked server-side.
"""

import hashlib
import secrets
from datetime import UTC, datetime, timedelta

from fastapi import Request, Response
from sqlmodel import Session, select

from app.core.config import settings
from app.models import User, UserSession

SESSION_COOKIE = "zarnegar_session"
SESSION_COOKIE_SECURE = "__Host-zarnegar_session"
CSRF_COOKIE = "zarnegar_csrf"
CSRF_COOKIE_SECURE = "__Host-zarnegar_csrf"


def _cookie_names(request: Request) -> tuple[str, str]:
    secure = request.url.scheme == "https"
    if secure:
        return SESSION_COOKIE_SECURE, CSRF_COOKIE_SECURE
    return SESSION_COOKIE, CSRF_COOKIE


def new_session_token() -> tuple[str, str]:
    """Return (raw cookie token, stored digest)."""
    raw = secrets.token_urlsafe(32)
    digest = hashlib.sha256(raw.encode()).hexdigest()
    return raw, digest


def _digest(raw: str) -> str:
    return hashlib.sha256(raw.encode()).hexdigest()


def create_session(
    session: Session, user: User, request: Request, response: Response
) -> UserSession:
    raw, digest = new_session_token()
    now = datetime.now(UTC)
    row = UserSession(
        token_digest=digest,
        csrf_token=secrets.token_urlsafe(24),
        user_id=user.id,
        created_at=now,
        last_seen_at=now,
        expires_at=now + timedelta(hours=settings.SESSION_ABSOLUTE_HOURS),
    )
    session.add(row)
    session.commit()
    session.refresh(row)

    session_name, csrf_name = _cookie_names(request)
    secure = request.url.scheme == "https"
    max_age = settings.SESSION_ABSOLUTE_HOURS * 3600
    response.set_cookie(
        session_name,
        raw,
        max_age=max_age,
        httponly=True,
        secure=secure,
        samesite="lax",
        path="/",
    )
    response.set_cookie(
        csrf_name,
        row.csrf_token,
        max_age=max_age,
        httponly=False,
        secure=secure,
        samesite="lax",
        path="/",
    )
    return row


def get_session_from_cookie(
    session: Session, request: Request
) -> UserSession | None:
    session_name, _ = _cookie_names(request)
    raw = request.cookies.get(session_name)
    if not raw:
        return None
    row = session.exec(
        select(UserSession).where(UserSession.token_digest == _digest(raw))
    ).first()
    if row is None:
        return None
    now = datetime.now(UTC)
    if row.expires_at < now:
        return None
    if row.last_seen_at and row.last_seen_at < now - timedelta(
        minutes=settings.SESSION_IDLE_MINUTES
    ):
        return None
    # Touch last-seen so the idle window is measured from real activity.
    row.last_seen_at = now
    session.add(row)
    session.commit()
    return row


def revoke_session(session: Session, request: Request) -> bool:
    session_name, _ = _cookie_names(request)
    raw = request.cookies.get(session_name)
    if not raw:
        return False
    row = session.exec(
        select(UserSession).where(UserSession.token_digest == _digest(raw))
    ).first()
    if row is None:
        return False
    session.delete(row)
    session.commit()
    return True


def revoke_all_user_sessions(session: Session, user: User) -> int:
    rows = session.exec(
        select(UserSession).where(UserSession.user_id == user.id)
    ).all()
    for row in rows:
        session.delete(row)
    session.commit()
    return len(rows)


def clear_cookies(request: Request, response: Response) -> None:
    session_name, csrf_name = _cookie_names(request)
    secure = request.url.scheme == "https"
    for name in (session_name, csrf_name):
        response.set_cookie(
            name,
            "",
            max_age=0,
            expires=0,
            httponly=True,
            secure=secure,
            samesite="lax",
            path="/",
        )
