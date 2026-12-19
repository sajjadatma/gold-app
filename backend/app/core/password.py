"""Password policy for new passwords (signup, reset, change).

NIST-aligned: length beats composition rules. Every new password must be at
least 15 characters, must not appear in a bundled list of the 10k most common
passwords, and must not contain the local part of the user's email address.
Passphrases with spaces are encouraged; complexity rules are not imposed.
"""

import functools
from pathlib import Path

from fastapi import HTTPException

MIN_LENGTH = 15

_DATA_FILE = Path(__file__).resolve().parents[1] / "data" / "common_passwords.txt"


@functools.lru_cache(maxsize=1)
def _common_passwords() -> frozenset[str]:
    return frozenset(
        line.strip().lower()
        for line in _DATA_FILE.read_text(encoding="utf-8", errors="ignore").splitlines()
        if line.strip()
    )


def validate_new_password(password: str, email: str | None = None) -> None:
    """Raise HTTPException(422) when the password violates the policy."""
    problems: list[str] = []
    if len(password) < MIN_LENGTH:
        problems.append(
            f"Password must be at least {MIN_LENGTH} characters long. "
            "A passphrase of several words works well."
        )
    if password.strip().lower() in _common_passwords():
        problems.append("This password is too common. Choose something more unique.")
    if email:
        local = email.split("@")[0].lower()
        # Only treat meaningful local parts as personal identifiers: a
        # 1-3 character local part appears inside most words.
        if len(local) >= 4 and local in password.lower():
            problems.append("Password must not contain your email name.")
    if problems:
        raise HTTPException(status_code=422, detail=" ".join(problems))
