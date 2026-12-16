"""Emails are localized to the recipient user's language."""

from app.utils import generate_new_account_email, generate_reset_password_email


def test_reset_password_email_in_english() -> None:
    email = generate_reset_password_email(
        "a@b.com", "a@b.com", "tok123", language="en"
    )
    assert "Password recovery" in email.subject
    assert 'dir="ltr"' in email.html_content
    assert "Reset your password" in email.html_content


def test_reset_password_email_in_persian() -> None:
    email = generate_reset_password_email(
        "a@b.com", "a@b.com", "tok123", language="fa"
    )
    assert "بازیابی" in email.subject
    assert 'dir="rtl"' in email.html_content
    assert "بازنشانی" in email.html_content


def test_new_account_email_in_persian() -> None:
    email = generate_new_account_email(
        "a@b.com", "a@b.com", "secret123", language="fa"
    )
    assert 'dir="rtl"' in email.html_content
    assert "خوش" in email.html_content


def test_new_account_email_defaults_to_persian() -> None:
    email = generate_new_account_email("a@b.com", "a@b.com", "secret123")
    assert 'dir="rtl"' in email.html_content
