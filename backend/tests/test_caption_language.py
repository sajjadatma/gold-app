"""Caption generation respects the brand's content language."""

from app.providers.ai import generate_caption


def _profile() -> dict:
    return {"identity": {"tagline": "crafted to be worn"}, "tone_of_voice": {}}


def test_fake_captions_default_to_persian() -> None:
    payload = generate_caption(
        "زرنگار",
        _profile(),
        "نگین طلایی",
        "ring",
        "yellow gold",
        None,
        content_language="fa",
    )
    assert payload["primary_caption"].strip() != ""
    assert any("\u0600" <= ch <= "\u06FF" for ch in payload["primary_caption"]), (
        "Persian content language must produce Persian captions"
    )
    assert any("\u0600" <= ch <= "\u06FF" for ch in payload["cta"]), (
        "Persian content language must produce a Persian CTA"
    )


def test_fake_captions_english_when_requested() -> None:
    payload = generate_caption(
        "Zarnegar",
        _profile(),
        "Gold ring",
        "ring",
        "yellow gold",
        None,
        content_language="en",
    )
    assert "Gold ring" in payload["primary_caption"]
    assert not any("\u0600" <= ch <= "\u06FF" for ch in payload["primary_caption"])
