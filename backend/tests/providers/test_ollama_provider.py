"""Ollama image provider: local FLUX.2 Klein via the Ollama HTTP API."""

import base64
from unittest.mock import patch

import httpx
import pytest

from app.core.config import Settings
from app.providers import ai as ai_module
from app.providers.ai import AIProviderError, generate_image


class _FakeResponse:
    def __init__(self, payload: dict):
        self._payload = payload

    def raise_for_status(self) -> None:
        return None

    def json(self) -> dict:
        return self._payload


def _png_b64() -> str:
    # 1x1 PNG, enough for the transport contract under test.
    return base64.b64encode(
        bytes.fromhex(
            "89504e470d0a1a0a0000000d494844520000000100000001080200000090"
            "7753de0000000c4944415408d763f8cfc00000030101"
            "0018458fb4270000000049454e44ae426082"
        )
    ).decode()


def _configure(monkeypatch, model: str = "x/flux2-klein:4b") -> None:
    monkeypatch.setattr(ai_module.settings, "AI_PROVIDER", "ollama")
    monkeypatch.setattr(ai_module.settings, "OLLAMA_BASE_URL", "http://localhost:11434")
    monkeypatch.setattr(ai_module.settings, "AI_IMAGE_MODEL", model)


def test_settings_accept_ollama_provider() -> None:
    settings = Settings(
        AI_PROVIDER="ollama",  # type: ignore[arg-type]
        SECRET_KEY="s",
        PROJECT_NAME="t",
        DATABASE_URL="postgresql://u:p@localhost:5432/d",  # noqa: S106
        FIRST_SUPERUSER="a@b.com",
        FIRST_SUPERUSER_PASSWORD="x" * 20,  # noqa: S106
    )
    assert settings.AI_PROVIDER == "ollama"


def test_generate_image_calls_ollama_generate(monkeypatch) -> None:
    _configure(monkeypatch)
    captured: dict = {}

    def fake_post(url: str, **kwargs):  # noqa: ARG001 - URL asserted via capture
        captured["url"] = url
        captured["json"] = kwargs.get("json")
        return _FakeResponse({"images": [_png_b64()]})

    with patch.object(ai_module.httpx, "post", side_effect=fake_post):
        result = generate_image("a gold ring on white", [], "1:1")

    assert result.startswith(b"\x89PNG")
    assert captured["url"] == "http://localhost:11434/api/generate"
    body = captured["json"]
    assert body["model"] == "x/flux2-klein:4b"
    assert "gold ring" in body["prompt"]
    assert body["stream"] is False


def test_generate_image_sends_reference_images(monkeypatch) -> None:
    _configure(monkeypatch)
    captured: dict = {}

    def fake_post(url: str, **kwargs):  # noqa: ARG001 - URL not asserted here
        captured["json"] = kwargs.get("json")
        return _FakeResponse({"images": [_png_b64()]})

    source = base64.b64decode(_png_b64())
    with patch.object(ai_module.httpx, "post", side_effect=fake_post):
        generate_image("same ring on marble", [source], "1:1")

    images = captured["json"]["images"]
    assert isinstance(images, list) and len(images) == 1
    assert images[0] == base64.b64encode(source).decode()


def test_ollama_connection_error_is_provider_error(monkeypatch) -> None:
    _configure(monkeypatch)

    def refused(url: str, **kwargs):  # noqa: ARG001 - request never inspects args
        raise httpx.ConnectError("connection refused")

    with patch.object(ai_module.httpx, "post", side_effect=refused):
        with pytest.raises(AIProviderError, match="Ollama"):
            generate_image("a gold ring", [], "1:1")
