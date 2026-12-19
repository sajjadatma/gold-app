import uuid
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy.exc import IntegrityError
from sqlmodel import col, delete, func, select

from app import crud
from app.api.deps import (
    CurrentUser,
    SessionDep,
    get_current_active_superuser,
)
from app.core.challenges import (
    PURPOSE_EMAIL_CHANGE,
    PURPOSE_INVITE,
    PURPOSE_SIGNUP,
    consume_challenge,
    create_challenge,
)
from app.core.config import settings
from app.core.password import validate_new_password
from app.core.security import get_password_hash, verify_password
from app.core.session import create_session, revoke_all_user_sessions
from app.models import (
    EmailChangeRequest,
    EmailConfirmRequest,
    InviteRequest,
    Item,
    Message,
    SignupEmailRequest,
    SignupRequest,
    UpdatePassword,
    User,
    UserCreate,
    UserPublic,
    UsersPublic,
    UserUpdate,
    UserUpdateMe,
)
from app.utils import generate_link_email, generate_new_account_email, send_email

router = APIRouter(prefix="/users", tags=["users"])

GENERIC_SIGNUP_MESSAGE = (
    "If that email can register, we sent a setup link to complete the account"
)
GENERIC_EMAIL_CHANGE_MESSAGE = (
    "If that email is available, we sent a confirmation link to both addresses"
)


@router.get(
    "/",
    dependencies=[Depends(get_current_active_superuser)],
    response_model=UsersPublic,
)
def read_users(session: SessionDep, skip: int = 0, limit: int = 100) -> Any:
    """
    Retrieve users.
    """

    count_statement = select(func.count()).select_from(User)
    count = session.exec(count_statement).one()

    statement = (
        select(User).order_by(col(User.created_at).desc()).offset(skip).limit(limit)
    )
    users = session.exec(statement).all()

    users_public = [UserPublic.model_validate(user) for user in users]
    return UsersPublic(data=users_public, count=count)


@router.post(
    "/", dependencies=[Depends(get_current_active_superuser)], response_model=UserPublic
)
def create_user(*, session: SessionDep, user_in: UserCreate) -> Any:
    """
    Create new user.
    """
    user = crud.get_user_by_email(session=session, email=user_in.email)
    if user:
        raise HTTPException(
            status_code=400,
            detail="The user with this email already exists in the system.",
        )

    user = crud.create_user(session=session, user_create=user_in)
    if settings.emails_enabled and user_in.email:
        email_data = generate_new_account_email(
            email_to=user.email,
            username=user_in.email,
            language=user.language,
        )
        send_email(
            email_to=user_in.email,
            subject=email_data.subject,
            html_content=email_data.html_content,
        )
    return user


@router.patch("/me", response_model=UserPublic)
def update_user_me(
    *, session: SessionDep, user_in: UserUpdateMe, current_user: CurrentUser
) -> Any:
    """
    Update own user (name and locale). Email changes go through
    /users/me/email-change so ownership of the new address is proven.
    """

    user_data = user_in.model_dump(exclude_unset=True)
    current_user.sqlmodel_update(user_data)
    session.add(current_user)
    session.commit()
    session.refresh(current_user)
    return current_user


@router.patch("/me/password", response_model=Message)
def update_password_me(
    *, session: SessionDep, body: UpdatePassword, current_user: CurrentUser
) -> Any:
    """
    Update own password.
    """
    verified, _ = verify_password(body.current_password, current_user.hashed_password)
    if not verified:
        raise HTTPException(status_code=400, detail="Incorrect password")
    if body.current_password == body.new_password:
        raise HTTPException(
            status_code=400, detail="New password cannot be the same as the current one"
        )
    hashed_password = get_password_hash(body.new_password)
    current_user.hashed_password = hashed_password
    session.add(current_user)
    session.commit()
    return Message(message="Password updated successfully")


@router.get("/me", response_model=UserPublic)
def read_user_me(current_user: CurrentUser) -> Any:
    """
    Get current user.
    """
    return current_user


@router.delete("/me", response_model=Message)
def delete_user_me(session: SessionDep, current_user: CurrentUser) -> Any:
    """
    Delete own user.
    """
    if current_user.is_superuser:
        raise HTTPException(
            status_code=403, detail="Super users are not allowed to delete themselves"
        )
    revoke_all_user_sessions(session, current_user)
    session.delete(current_user)
    session.commit()
    return Message(message="User deleted successfully")


@router.post("/signup-email", response_model=Message)
def request_signup_email(session: SessionDep, body: SignupEmailRequest) -> Any:
    """
    Ask for a self-service signup link. The response is identical whether or
    not the email can register, to prevent account enumeration. Closed while
    the pilot is invite-only (ALLOW_OPEN_SIGNUP).
    """
    if settings.ALLOW_OPEN_SIGNUP and not crud.get_user_by_email(
        session=session, email=body.email
    ):
        token = create_challenge(
            session, purpose=PURPOSE_SIGNUP, email=body.email
        )
        email_data = generate_link_email(
            email_to=body.email,
            key="signup_invite",
            token=token,
            link_path="/signup",
            language="fa",
        )
        send_email(
            email_to=body.email,
            subject=email_data.subject,
            html_content=email_data.html_content,
        )
    return Message(message=GENERIC_SIGNUP_MESSAGE)


@router.post("/invites", response_model=Message)
def invite_user(
    session: SessionDep,
    body: InviteRequest,
    current_user: Annotated[  # noqa: ARG001 - guards superuser-only access
        User, Depends(get_current_active_superuser)
    ],
) -> Any:
    """
    Invite an email address to set up an account (superuser only).
    """
    token = create_challenge(session, purpose=PURPOSE_INVITE, email=body.email)
    email_data = generate_link_email(
        email_to=body.email,
        key="signup_invite",
        token=token,
        link_path="/signup",
        language="fa",
    )
    send_email(
        email_to=body.email,
        subject=email_data.subject,
        html_content=email_data.html_content,
    )
    return Message(message="Invitation sent")


@router.post("/signup", response_model=UserPublic)
def signup(
    session: SessionDep,
    request: Request,
    response: Response,
    body: SignupRequest,
) -> Any:
    """
    Complete account setup from a signup/invite link: proves ownership of the
    email address before the account exists.
    """
    challenge = consume_challenge(
        session, token=body.token, purposes={PURPOSE_SIGNUP, PURPOSE_INVITE}
    )
    if crud.get_user_by_email(session=session, email=challenge.email):
        raise HTTPException(status_code=400, detail="Invalid or expired link")
    validate_new_password(body.password, challenge.email)
    try:
        user = crud.create_user(
            session=session,
            user_create=UserCreate(
                email=challenge.email, password=body.password, full_name=body.full_name
            ),
        )
    except IntegrityError:
        raise HTTPException(
            status_code=400, detail="Invalid or expired link"
        ) from None
    create_session(session, user, request, response)
    return user


@router.post("/me/email-change", response_model=Message)
def request_email_change(
    session: SessionDep, body: EmailChangeRequest, current_user: CurrentUser
) -> Any:
    """
    Request changing the account email. Requires the current password; the
    new address must confirm ownership via the emailed link.
    """
    verified, _ = verify_password(
        body.current_password, current_user.hashed_password
    )
    if not verified:
        raise HTTPException(status_code=400, detail="Incorrect password")
    existing = crud.get_user_by_email(session=session, email=body.new_email)
    if existing and existing.id != current_user.id:
        raise HTTPException(
            status_code=409, detail="User with this email already exists"
        )
    token = create_challenge(
        session,
        purpose=PURPOSE_EMAIL_CHANGE,
        email=body.new_email,
        user_id=current_user.id,
    )
    confirm = generate_link_email(
        email_to=body.new_email,
        key="email_change",
        token=token,
        link_path="/settings",
        language=current_user.language,
    )
    notice = generate_link_email(
        email_to=current_user.email,
        key="email_change_notice",
        token=token,
        link_path="/settings",
        language=current_user.language,
    )
    send_email(
        email_to=body.new_email,
        subject=confirm.subject,
        html_content=confirm.html_content,
    )
    send_email(
        email_to=current_user.email,
        subject=notice.subject,
        html_content=notice.html_content,
    )
    return Message(message=GENERIC_EMAIL_CHANGE_MESSAGE)


@router.post("/me/email-confirm", response_model=UserPublic)
def confirm_email_change(
    session: SessionDep,
    request: Request,
    response: Response,
    body: EmailConfirmRequest,
    current_user: CurrentUser,
) -> Any:
    """
    Confirm an email change with the emailed link.
    """
    challenge = consume_challenge(
        session, token=body.token, purposes={PURPOSE_EMAIL_CHANGE}
    )
    if challenge.user_id != current_user.id:
        raise HTTPException(status_code=400, detail="Invalid or expired link")
    existing = crud.get_user_by_email(session=session, email=challenge.email)
    if existing and existing.id != current_user.id:
        raise HTTPException(
            status_code=409, detail="User with this email already exists"
        )
    current_user.email = challenge.email
    session.add(current_user)
    session.commit()
    session.refresh(current_user)
    # Reissue the session cookie so the browser keeps a valid session bound
    # to the same account (the session row is unchanged).
    create_session(session, current_user, request, response)
    return current_user


@router.get("/{user_id}", response_model=UserPublic)
def read_user_by_id(
    user_id: uuid.UUID, session: SessionDep, current_user: CurrentUser
) -> Any:
    """
    Get a specific user by id.
    """
    user = session.get(User, user_id)
    if user == current_user:
        return user
    if not current_user.is_superuser:
        raise HTTPException(
            status_code=403,
            detail="The user doesn't have enough privileges",
        )
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.patch(
    "/{user_id}",
    dependencies=[Depends(get_current_active_superuser)],
    response_model=UserPublic,
)
def update_user(
    *,
    session: SessionDep,
    user_id: uuid.UUID,
    user_in: UserUpdate,
) -> Any:
    """
    Update a user.
    """

    db_user = session.get(User, user_id)
    if not db_user:
        raise HTTPException(
            status_code=404,
            detail="The user with this id does not exist in the system",
        )
    if user_in.email:
        existing_user = crud.get_user_by_email(session=session, email=user_in.email)
        if existing_user and existing_user.id != user_id:
            raise HTTPException(
                status_code=409, detail="User with this email already exists"
            )

    db_user = crud.update_user(session=session, db_user=db_user, user_in=user_in)
    return db_user


@router.delete("/{user_id}", dependencies=[Depends(get_current_active_superuser)])
def delete_user(
    session: SessionDep, current_user: CurrentUser, user_id: uuid.UUID
) -> Message:
    """
    Delete a user.
    """
    user = session.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user == current_user:
        raise HTTPException(
            status_code=403, detail="Super users are not allowed to delete themselves"
        )
    statement = delete(Item).where(col(Item.owner_id) == user_id)
    session.exec(statement)
    revoke_all_user_sessions(session, user)
    session.delete(user)
    session.commit()
    return Message(message="User deleted successfully")
