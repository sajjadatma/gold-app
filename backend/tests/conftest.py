import os
from collections.abc import Generator

# Tests always use the fake AI providers, regardless of the developer's
# local .env (which may point AI_PROVIDER at mflux/openai).
os.environ["AI_PROVIDER"] = "fake"
os.environ["IMAGE_PROVIDER"] = "default"
os.environ["KIE_PRODUCT_REVIEW"] = "false"
os.environ["DINO_DIRECTORY"] = ""

# Keep the in-process login throttle from tripping across the suite; the
# limiter's own behavior is covered by a dedicated test with a patched
# threshold.
os.environ.setdefault("LOGIN_RATE_LIMIT_MAX_FAILURES", "1000")

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session, delete

from app.core.config import settings
from app.core.db import engine, init_db
from app.main import app
from app.models import EmailChallenge, Item, User, UserSession
from tests.utils.user import authentication_token_from_email
from tests.utils.utils import get_superuser_token_headers


@pytest.fixture(scope="session", autouse=True)
def db() -> Generator[Session]:
    with Session(engine) as session:
        init_db(session)
        yield session
        statement = delete(UserSession)
        session.execute(statement)
        statement = delete(EmailChallenge)
        session.execute(statement)
        statement = delete(Item)
        session.execute(statement)
        statement = delete(User)
        session.execute(statement)
        session.commit()


@pytest.fixture(scope="module")
def client() -> Generator[TestClient]:
    with TestClient(app) as c:
        yield c


@pytest.fixture(scope="module")
def superuser_token_headers(client: TestClient) -> dict[str, str]:
    return get_superuser_token_headers(client)


@pytest.fixture(scope="module")
def normal_user_token_headers(client: TestClient, db: Session) -> dict[str, str]:
    return authentication_token_from_email(
        client=client, email=settings.EMAIL_TEST_USER, db=db
    )
