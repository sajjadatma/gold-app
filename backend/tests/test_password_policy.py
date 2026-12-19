import pytest
from fastapi import HTTPException

from app.core.password import _common_passwords, validate_new_password


def test_accepts_password_when_short_local_part_not_really_present() -> None:
    # A 1-2 character local part would otherwise reject nearly every
    # password (a 2-char local part appears in most words); the email check
    # only applies to local parts of meaningful length.
    validate_new_password("abc-unrelated-passphrase-1", "ab@x.com")
    validate_new_password("totally-unrelated-passphrase", None)


def test_rejects_password_containing_long_email_local_part() -> None:
    with pytest.raises(HTTPException) as exc:
        validate_new_password("goldsmith-jewelry-passphrase", "goldsmith@x.com")
    assert exc.value.status_code == 422


def test_rejects_short_password() -> None:
    with pytest.raises(HTTPException):
        validate_new_password("short", None)


def test_rejects_listed_common_password() -> None:
    listed = next(p for p in sorted(_common_passwords()) if len(p) >= 15)
    with pytest.raises(HTTPException):
        validate_new_password(listed, None)
