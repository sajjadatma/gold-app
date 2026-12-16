import logging
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any

import emails
import jwt
from jinja2 import Template
from jwt.exceptions import InvalidTokenError

from app.core import security
from app.core.config import settings

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@dataclass
class EmailData:
    html_content: str
    subject: str


# Email copy localized per recipient language (fa/en). Subjects carry the
# project name separately, so they hold no project-specific text.
EMAIL_STRINGS: dict[str, dict[str, dict[str, str]]] = {
    "reset_password": {
        "fa": {
            "subject": f"بازیابی رمز عبور",
            "heading": "بازنشانی رمز عبور",
            "greeting": "سلام",
            "body": "درخواستی برای بازنشانی رمز عبور حساب شما دریافت کردیم. با کلیک روی دکمه زیر رمز جدیدی انتخاب کنید:",
            "button": "بازنشانی رمز عبور",
            "copy_link": "یا این پیوند را در مرورگر خود بچسبانید:",
            "expiry": "این پیوند تا",
            "hours": "ساعت اعتبار دارد.",
            "ignore": "اگر درخواست بازیابی رمز عبور نداده‌اید، این ایمیل را نادیده بگیرید.",
            "rights": "تمام حقوق محفوظ است.",
        },
        "en": {
            "subject": "Password recovery",
            "heading": "Reset your password",
            "greeting": "Hi",
            "body": "We've received a request to reset the password for your account. Choose a new one by clicking the button below:",
            "button": "Reset password",
            "copy_link": "Or copy and paste this link into your browser:",
            "expiry": "This link will expire in",
            "hours": "hours.",
            "ignore": "If you didn't request a password recovery, you can safely ignore this email.",
            "rights": "All rights reserved.",
        },
    },
    "new_account": {
        "fa": {
            "subject": "حساب کاربری جدید",
            "heading": "به زرنگار خوش آمدید!",
            "body": "حساب شما با موفقیت ساخته شد و آماده استفاده است. اطلاعات ورود شما:",
            "username_label": "نام کاربری",
            "password_label": "رمز عبور",
            "get_started": "برای شروع، وارد داشبورد شوید:",
            "button": "ورود به داشبورد",
            "security_note": "به دلایل امنیتی، پس از اولین ورود رمز عبور خود را تغییر دهید.",
            "rights": "تمام حقوق محفوظ است.",
        },
        "en": {
            "subject": "New account",
            "heading": "Welcome!",
            "body": "Your account has been successfully created and is ready to use. These are your credentials:",
            "username_label": "Username",
            "password_label": "Password",
            "get_started": "Get started by signing in to your dashboard:",
            "button": "Go to Dashboard",
            "security_note": "For security reasons, change your password after your first sign in.",
            "rights": "All rights reserved.",
        },
    },
}


def render_email_template(*, template_name: str, context: dict[str, Any]) -> str:
    template_str = (
        Path(__file__).parent / "email-templates" / template_name
    ).read_text()
    template: Template = Template(template_str)
    html_content = template.render(context)
    return html_content


def send_email(
    *,
    email_to: str,
    subject: str = "",
    html_content: str = "",
) -> None:
    assert settings.emails_enabled, "no provided configuration for email variables"
    assert settings.EMAILS_FROM_EMAIL  # For type checker
    message = emails.message.Message(
        subject=subject,
        html=html_content,
        mail_from=(settings.EMAILS_FROM_NAME, settings.EMAILS_FROM_EMAIL),
    )
    smtp_options = {"host": settings.SMTP_HOST, "port": settings.SMTP_PORT}
    if settings.SMTP_TLS:
        smtp_options["tls"] = True
    elif settings.SMTP_SSL:
        smtp_options["ssl"] = True
    if settings.SMTP_USER:
        smtp_options["user"] = settings.SMTP_USER
    if settings.SMTP_PASSWORD:
        smtp_options["password"] = settings.SMTP_PASSWORD
    response = message.send(to=email_to, smtp=smtp_options)
    logger.info(f"send email result: {response}")


def generate_test_email(email_to: str) -> EmailData:
    project_name = settings.PROJECT_NAME
    subject = f"{project_name} - Test email"
    html_content = render_email_template(
        template_name="test_email.html",
        context={"project_name": settings.PROJECT_NAME, "email": email_to},
    )
    return EmailData(html_content=html_content, subject=subject)


def generate_reset_password_email(
    email_to: str, email: str, token: str, language: str = "fa"
) -> EmailData:
    project_name = settings.PROJECT_NAME
    texts = EMAIL_STRINGS["reset_password"][language]
    subject = f"{project_name} - {texts['subject']}"
    link = f"{settings.FRONTEND_HOST}/reset-password?token={token}"
    html_content = render_email_template(
        template_name="reset_password.html",
        context={
            "project_name": settings.PROJECT_NAME,
            "username": email,
            "email": email_to,
            "valid_hours": settings.EMAIL_RESET_TOKEN_EXPIRE_HOURS,
            "link": link,
            "dir": "rtl" if language == "fa" else "ltr",
            "lang": "fa" if language == "fa" else "en",
            "texts": texts,
        },
    )
    return EmailData(html_content=html_content, subject=subject)


def generate_new_account_email(
    email_to: str, username: str, password: str, language: str = "fa"
) -> EmailData:
    project_name = settings.PROJECT_NAME
    texts = EMAIL_STRINGS["new_account"][language]
    subject = f"{project_name} - {texts['subject']}"
    html_content = render_email_template(
        template_name="new_account.html",
        context={
            "project_name": settings.PROJECT_NAME,
            "username": username,
            "password": password,
            "email": email_to,
            "link": settings.FRONTEND_HOST,
            "dir": "rtl" if language == "fa" else "ltr",
            "lang": "fa" if language == "fa" else "en",
            "texts": texts,
        },
    )
    return EmailData(html_content=html_content, subject=subject)


def generate_password_reset_token(email: str) -> str:
    delta = timedelta(hours=settings.EMAIL_RESET_TOKEN_EXPIRE_HOURS)
    now = datetime.now(UTC)
    expires = now + delta
    exp = expires.timestamp()
    encoded_jwt = jwt.encode(
        {"exp": exp, "nbf": now, "sub": email},
        settings.SECRET_KEY,
        algorithm=security.ALGORITHM,
    )
    return encoded_jwt


def verify_password_reset_token(token: str) -> str | None:
    try:
        decoded_token = jwt.decode(
            token, settings.SECRET_KEY, algorithms=[security.ALGORITHM]
        )
        return str(decoded_token["sub"])
    except InvalidTokenError:
        return None
