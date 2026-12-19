import uuid as uuid_mod
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app import crud
from app.models import EmailChallenge, User, UserCreate, UserSession


def _create_user(session: Session, email: str) -> User:
    return crud.create_user(
        session=session,
        user_create=UserCreate(email=email, password="roundtrip-password-1"),
    )


def test_user_session_roundtrip(db: Session) -> None:
    user = _create_user(
        db, f"session-roundtrip-{uuid_mod.uuid4()}@example.com"
    )
    now = datetime.now(UTC)
    digest = uuid_mod.uuid4().hex * 2
    row = UserSession(
        token_digest=digest,
        csrf_token="csrf-value",
        user_id=user.id,
        created_at=now,
        last_seen_at=now,
        expires_at=now + timedelta(hours=12),
    )
    db.add(row)
    db.commit()
    db.refresh(row)

    stored = db.exec(
        select(UserSession).where(UserSession.token_digest == digest)
    ).one()
    assert stored.id == row.id
    assert stored.user_id == user.id
    assert stored.csrf_token == "csrf-value"
    assert stored.expires_at > stored.created_at


def test_user_session_token_digest_unique(db: Session) -> None:
    user = _create_user(db, f"session-unique-{uuid_mod.uuid4()}@example.com")
    now = datetime.now(UTC)
    digest = uuid_mod.uuid4().hex * 2
    for _ in range(2):
        db.add(
            UserSession(
                token_digest=digest,
                csrf_token="csrf",
                user_id=user.id,
                created_at=now,
                last_seen_at=now,
                expires_at=now + timedelta(hours=12),
            )
        )
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()
    assert db.exec(
        select(UserSession).where(UserSession.token_digest == digest)
    ).all() == []


def test_email_challenge_roundtrip(db: Session) -> None:
    now = datetime.now(UTC)
    digest = uuid_mod.uuid4().hex * 2
    row = EmailChallenge(
        purpose="signup",
        email=f"signup-challenge-{uuid_mod.uuid4()}@example.com",
        user_id=None,
        token_digest=digest,
        created_at=now,
        expires_at=now + timedelta(hours=1),
        consumed_at=None,
    )
    db.add(row)
    db.commit()
    db.refresh(row)

    stored = db.exec(
        select(EmailChallenge).where(EmailChallenge.token_digest == digest)
    ).one()
    assert stored.purpose == "signup"
    assert stored.user_id is None
    assert stored.consumed_at is None
    assert stored.expires_at > stored.created_at


def test_email_challenge_token_digest_unique(db: Session) -> None:
    now = datetime.now(UTC)
    digest = uuid_mod.uuid4().hex * 2
    for _ in range(2):
        db.add(
            EmailChallenge(
                purpose="reset",
                email=f"dup-{uuid_mod.uuid4()}@example.com",
                token_digest=digest,
                created_at=now,
                expires_at=now + timedelta(hours=1),
            )
        )
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()
    assert db.exec(
        select(EmailChallenge).where(EmailChallenge.token_digest == digest)
    ).all() == []
