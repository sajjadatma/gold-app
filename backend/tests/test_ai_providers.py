import base64
import io

import httpx
import pytest
from PIL import Image

from app.core.config import settings
from app.providers import ai
from app.providers.ai import (
    AIProviderError,
    analyze_brand,
    evaluate_integrity,
    generate_caption,
    generate_image,
    generate_model_previews,
    generate_text,
    image_model_name,
)


def _png(size: tuple[int, int], color: tuple[int, int, int]) -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", size, color).save(buffer, format="PNG")
    return buffer.getvalue()


def test_fake_image_generation_is_deterministic_and_decodable() -> None:
    source = _png((120, 90), (180, 150, 110))
    first = generate_image("studio jewelry photo", [source], "4:5")
    second = generate_image("studio jewelry photo", [source], "4:5")
    assert first == second
    image = Image.open(io.BytesIO(first))
    assert image.size == (1024, 1280)
    assert image.format == "PNG"


def test_model_previews_generate_requested_count() -> None:
    previews = generate_model_previews("Maison Or", {"age_range": "25-35"}, count=3)
    assert len(previews) == 3
    assert all(Image.open(io.BytesIO(preview)).format == "PNG" for preview in previews)


def test_fake_integrity_passes_identical_images() -> None:
    image = _png((200, 200), (160, 130, 90))
    result = evaluate_integrity(image, image, "Gold ring")
    assert result["status"] == "passed"
    assert result["checks"]


def test_fake_integrity_fails_material_difference() -> None:
    source = _png((200, 200), (0, 0, 0))
    generated = _png((200, 200), (255, 255, 255))
    result = evaluate_integrity(source, generated, "Gold ring")
    assert result["status"] == "failed"


def test_image_model_name_reflects_provider(monkeypatch) -> None:
    """Generation records must name the model actually called."""
    monkeypatch.setattr(settings, "AI_PROVIDER", "mflux")
    monkeypatch.setattr(settings, "MFLUX_BASE_MODEL", "flux2-klein-4b")
    assert image_model_name() == "flux2-klein-4b"
    monkeypatch.setattr(settings, "AI_PROVIDER", "fake")
    assert image_model_name() == "fake"


def test_real_image_provider_integrity_is_needs_review(monkeypatch) -> None:
    """The pixel-diff heuristic is a fake-provider stand-in; a real image
    model restyles backgrounds by design, so without a vision judge the
    output must be flagged for human comparison instead of auto-failed."""
    monkeypatch.setattr(settings, "AI_PROVIDER", "mflux")
    source = _png((200, 200), (0, 0, 0))
    generated = _png((200, 200), (255, 255, 255))
    result = evaluate_integrity(source, generated, "Gold ring")
    assert result["status"] == "needs_review"
    assert "manual" in result["summary"].lower() or "compare" in result["summary"].lower()


def test_fake_text_provider_is_available_without_credentials() -> None:
    assert generate_text("system", "prompt") == "Fake provider response"


def test_configured_paid_provider_without_credentials_is_rejected(
    monkeypatch,
) -> None:
    monkeypatch.setattr(settings, "AI_PROVIDER", "openai")
    monkeypatch.setattr(settings, "AI_API_KEY", None)
    with pytest.raises(AIProviderError):
        generate_image("prompt", [b"image"], "1:1")
    with pytest.raises(AIProviderError):
        generate_text("system", "prompt")
    with pytest.raises(AIProviderError):
        generate_caption("Maison Or", {}, "Ring", "ring", None, None)
    with pytest.raises(AIProviderError):
        analyze_brand("Maison Or", [])
    with pytest.raises(AIProviderError):
        evaluate_integrity(b"source", b"generated", "Gold ring")


def test_real_image_edits_send_all_reference_images(monkeypatch) -> None:
    monkeypatch.setattr(settings, "AI_PROVIDER", "openai")
    monkeypatch.setattr(settings, "AI_API_KEY", "test-key")
    calls: dict[str, object] = {}

    def fake_post(url: str, **kwargs: object) -> httpx.Response:
        calls["url"] = url
        calls["kwargs"] = kwargs
        png = _png((32, 32), (5, 10, 15))
        calls["png"] = png
        return httpx.Response(
            200,
            request=httpx.Request("POST", url),
            json={"data": [{"b64_json": base64.b64encode(png).decode()}]},
        )

    monkeypatch.setattr(ai.httpx, "post", fake_post)
    source = _png((64, 64), (1, 2, 3))
    model_reference = _png((64, 64), (9, 8, 7))

    result = generate_image("prompt", [source, model_reference], "1:1")

    assert Image.open(io.BytesIO(result)).size == (32, 32)
    kwargs = calls["kwargs"]
    assert len(kwargs["files"]) == 2  # type: ignore[index]
    assert kwargs["data"]["model"] == settings.AI_IMAGE_MODEL  # type: ignore[index]
    assert kwargs["files"][0][1][1] == source  # type: ignore[index]
    assert kwargs["files"][1][1][1] == model_reference  # type: ignore[index]


def test_fake_transparent_background_edit_returns_rgba() -> None:
    source = _png((120, 90), (180, 150, 110))
    result = generate_image(
        "Remove the background completely and return the jewelry on a transparent background.",
        [source],
        "1:1",
    )
    image = Image.open(io.BytesIO(result))
    assert image.mode == "RGBA"
    alpha_min = image.getextrema()[3][0]
    assert alpha_min < 255
