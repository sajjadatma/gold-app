"""Single-use email challenge tokens (signup/invite/reset/email change).

Only the SHA-256 digest of the token is stored. Consumption is atomic: one
UPDATE with `consumed_at IS NULL AND expires_at > now()` guards, so two
requests racing on the same link produce exactly one success.
"""

import hashlib
import secrets
import uuid
from datetime import UTC, datetime, timedelta

from fastapi import HTTPException
from sqlmodel import Session, select

from app.models import EmailChallenge

PURPOSE_SIGNUP = "signup"
PURPOSE_INVITE = "invite"
PURPOSE_RESET = "reset"
PURPOSE_EMAIL_CHANGE = "email_change"


def _digest(raw: str) -> str:
    return hashlib.sha256(raw.encode()).hexdigest()


def create_challenge(
    session: Session,
    *,
    purpose: str,
    email: str,
    user_id: uuid.UUID | None = None,
    hours: int = 1,
) -> str:
    """Create a challenge and return the raw token (goes in the email link)."""
    raw = secrets.token_urlsafe(32)
    now = datetime.now(UTC)
    row = EmailChallenge(
        purpose=purpose,
        email=email,
        user_id=user_id,
        token_digest=_digest(raw),
        created_at=now,
        expires_at=now + timedelta(hours=hours),
    )
    session.add(row)
    session.commit()
    return raw


def consume_challenge(
    session: Session,
    *,
    token: str,
    purposes: set[str],
) -> EmailChallenge:
    """Atomically consume a single-use token or raise HTTPException(400)."""
    now = datetime.now(UTC)
    # Postgres-side single-use guard: at most one caller flips consumed_at.
    result = session.exec(
        select(EmailChallenge)
        .where(EmailChallenge.token_digest == _digest(token))
        .where(EmailChallenge.consumed_at.is_(None))  # type: ignore[attr-defined]
        .where(EmailChallenge.expires_at > now)
        .with_for_update(skip_locked=False)
    ).first()
    if result is None or result.purpose not in purposes:
        raise HTTPException(status_code=400, detail="Invalid or expired link")
    result.consumed_at = now
    session.add(result)
    session.commit()
    session.refresh(result)
    return result
