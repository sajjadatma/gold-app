from collections import defaultdict, deque
from datetime import UTC, datetime, timedelta
from threading import Lock
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.responses import HTMLResponse
from fastapi.security import OAuth2PasswordRequestForm

from app import crud
from app.api.deps import CurrentUser, SessionDep, get_current_active_superuser
from app.core.challenges import PURPOSE_RESET, consume_challenge, create_challenge
from app.core.config import settings
from app.core.password import validate_new_password
from app.core.security import get_password_hash
from app.core.session import (
    clear_cookies,
    create_session,
    revoke_all_user_sessions,
    revoke_session,
)
from app.models import Message, NewPassword, User, UserPublic
from app.utils import (
    generate_password_reset_token,
    generate_reset_password_email,
    send_email,
)

router = APIRouter(tags=["login"])

_failed_logins: dict[tuple[str, str], deque[datetime]] = defaultdict(deque)
_failed_logins_lock = Lock()


def reset_rate_limit_state() -> None:
    """Clear throttling state (used by tests)."""
    with _failed_logins_lock:
        _failed_logins.clear()


def _prune_and_count(key: tuple[str, str], now: datetime) -> int:
    window = timedelta(minutes=settings.LOGIN_RATE_LIMIT_WINDOW_MINUTES)
    with _failed_logins_lock:
        attempts = _failed_logins[key]
        while attempts and attempts[0] < now - window:
            attempts.popleft()
        count = len(attempts)
        if not attempts:
            # Drop drained entries so the map cannot grow without bound.
            _failed_logins.pop(key, None)
        return count


def _register_failure(key: tuple[str, str]) -> None:
    now = datetime.now(UTC)
    with _failed_logins_lock:
        _failed_logins[key].append(now)


def _limited(key: tuple[str, str]) -> bool:
    now = datetime.now(UTC)
    return (
        _prune_and_count(key, now)
        >= max(settings.LOGIN_RATE_LIMIT_MAX_FAILURES, 1)
    )


def _login_key(request: Request, username: str) -> tuple[str, str]:
    ip = request.client.host if request.client else "unknown"
    return ip, username.strip().lower()


@router.post("/login/access-token", response_model=UserPublic)
def login_access_token(
    session: SessionDep,
    request: Request,
    response: Response,
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
) -> Any:
    """
    OAuth2 compatible token login: sets a server-side session cookie
    for future requests and returns the logged-in user.
    """
    key = _login_key(request, form_data.username)
    if _limited(key):
        raise HTTPException(
            status_code=429, detail="Too many attempts. Try again later."
        )
    user = crud.authenticate(
        session=session, email=form_data.username, password=form_data.password
    )
    if not user:
        _register_failure(key)
        raise HTTPException(status_code=400, detail="Incorrect email or password")
    elif not user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user")
    with _failed_logins_lock:
        _failed_logins.pop(key, None)
    create_session(session, user, request, response)
    return user


@router.post("/login/logout", response_model=Message)
def logout(
    session: SessionDep,
    request: Request,
    response: Response,
    current_user: CurrentUser,  # noqa: ARG001 - dependency validates the session
) -> Any:
    """
    Revoke the current browser session and clear its cookies.
    """
    revoke_session(session, request)
    clear_cookies(request, response)
    return Message(message="Logged out")


@router.post("/login/test-token", response_model=UserPublic)
def test_token(current_user: CurrentUser) -> Any:
    """
    Test session
    """
    return current_user


@router.post("/password-recovery/{email}")
def recover_password(email: str, session: SessionDep) -> Message:
    """
    Password Recovery
    """
    user = crud.get_user_by_email(session=session, email=email)

    # Always return the same response to prevent email enumeration attacks
    # Only send email if user actually exists
    if user and user.is_active:
        token = create_challenge(
            session,
            purpose=PURPOSE_RESET,
            email=user.email,
            user_id=user.id,
            hours=settings.EMAIL_RESET_TOKEN_EXPIRE_HOURS,
        )
        email_data = generate_reset_password_email(
            email_to=user.email,
            email=user.email,
            token=token,
            language=user.language,
        )
        send_email(
            email_to=user.email,
            subject=email_data.subject,
            html_content=email_data.html_content,
        )
    return Message(
        message="If that email is registered, we sent a password recovery link"
    )


@router.post("/reset-password/")
def reset_password(session: SessionDep, body: NewPassword) -> Message:
    """
    Reset password
    """
    validate_new_password(body.new_password)
    challenge = consume_challenge(session, token=body.token, purposes={PURPOSE_RESET})
    user = (
        session.get(User, challenge.user_id) if challenge.user_id is not None else None
    )
    if not user or not user.is_active:
        raise HTTPException(status_code=400, detail="Invalid token")
    user.hashed_password = get_password_hash(body.new_password)
    session.add(user)
    # A password reset ends every existing session for the account.
    revoke_all_user_sessions(session, user)
    return Message(message="Password updated successfully")


@router.post(
    "/password-recovery-html-content/{email}",
    dependencies=[Depends(get_current_active_superuser)],
    response_class=HTMLResponse,
)
def recover_password_html_content(email: str, session: SessionDep) -> Any:
    """
    HTML Content for Password Recovery
    """
    user = crud.get_user_by_email(session=session, email=email)

    if not user:
        raise HTTPException(
            status_code=404,
            detail="The user with this username does not exist in the system.",
        )
    password_reset_token = generate_password_reset_token(email=email)
    email_data = generate_reset_password_email(
        email_to=user.email, email=email, token=password_reset_token
    )

    return HTMLResponse(
        content=email_data.html_content, headers={"subject:": email_data.subject}
    )
