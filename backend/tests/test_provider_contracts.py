"""Contract tests for production adapters, with no external requests or credentials."""

import asyncio
import base64
import io
import json
import runpy
import uuid
from typing import Any
from unittest.mock import AsyncMock, Mock

import httpx
import pytest

from app.core.config import settings
from app.modules.publishing.models import SocialConnection
from app.providers import ai, instagram, ocr, storage
from app.workers import tasks

API = "https://provider.test/v1"


@pytest.fixture
def _model(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "AI_PROVIDER", "openai")
    monkeypatch.setattr(settings, "AI_API_KEY", "synthetic-api-key")
    monkeypatch.setattr(settings, "AI_API_BASE", API)


def response(payload: Any, status: int = 200) -> httpx.Response:
    return httpx.Response(status, json=payload, request=httpx.Request("POST", API))


def chat(content: str) -> httpx.Response:
    return response({"choices": [{"message": {"content": content}}]})


def test_analysis_merges_chunks_and_caps_input(
    _model: None, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(settings, "AI_ANALYSIS_CHUNK_CHARS", 25)
    monkeypatch.setattr(settings, "AI_MAX_ANALYSIS_CHUNKS", 2)
    first = {
        "identity": {"story": "short", "preferred": True},
        "additional_sections": [{"title": "Packaging", "content": ["Paper"]}],
        "dos": ["Use gold"],
        "uncertainties": [],
    }
    second = {
        "identity": {
            "story": "more complete story",
            "preferred": False,
            "tagline": "Studio",
        },
        "additional_sections": [
            {"title": "packaging", "content": ["Paper", "No plastic"]}
        ],
        "dos": ["Use gold", "Use paper"],
    }
    post = Mock(
        side_effect=[
            chat("```json\n" + json.dumps(first) + "\n```"),
            chat(json.dumps(second)),
        ]
    )
    monkeypatch.setattr(ai.httpx, "post", post)
    src = ai.AnalysisSource(
        "book.pdf",
        "brand_book",
        text="First paragraph about gold.\n\nSecond paragraph about boxes.\n\nThird paragraph omitted.",
        image=b"sample",
    )
    result = ai.analyze_brand("Aurum", [src])
    assert result["identity"] == {
        "story": "more complete story",
        "preferred": True,
        "tagline": "Studio",
    }
    assert result["dos"] == ["Use gold", "Use paper"]
    assert result["additional_sections"] == [
        {"title": "Packaging", "content": ["Paper", "No plastic"]}
    ]
    assert "later pages" in result["uncertainties"][0]
    assert post.call_count == 2
    requests = [c.kwargs["json"]["messages"][1]["content"] for c in post.call_args_list]
    assert requests[0][1]["image_url"]["url"].endswith(
        base64.b64encode(b"sample").decode()
    )
    assert len(requests[1]) == 1
    assert "Third paragraph" not in repr(requests)


def test_analysis_warns_without_text_and_rejects_non_object(
    _model: None, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(ai.httpx, "post", Mock(side_effect=[chat("{}"), chat("[]")]))
    result = ai.analyze_brand("Aurum", [])
    assert "No embedded PDF text" in result["uncertainties"][0]
    with pytest.raises(ValueError, match="not an object"):
        ai.analyze_brand("Aurum", [])


def test_image_transport_handles_edit_and_download(
    _model: None, monkeypatch: pytest.MonkeyPatch
) -> None:
    url = "https://provider.test/output.png"
    post = Mock(
        side_effect=[
            response({"data": [{"b64_json": "aW1hZ2U="}]}),
            response({"data": [{"url": url}]}),
        ]
    )
    get = Mock(
        return_value=httpx.Response(
            200, content=b"downloaded", request=httpx.Request("GET", url)
        )
    )
    monkeypatch.setattr(ai.httpx, "post", post)
    monkeypatch.setattr(ai.httpx, "get", get)
    assert ai.generate_image("gold ring", [b"original"], "4:5") == b"image"
    assert ai.generate_image("gold ring", [], "1:1") == b"downloaded"
    edit, generation = post.call_args_list
    assert edit.args[0] == API + "/images/edits"
    assert edit.kwargs["data"]["size"] == "1024x1280"
    assert edit.kwargs["files"]["image"][1] == b"original"
    assert generation.args[0] == API + "/images/generations"
    assert generation.kwargs["json"]["n"] == 1
    get.assert_called_once_with(url, timeout=120)


def test_caption_and_integrity_validate_provider_response(
    _model: None, monkeypatch: pytest.MonkeyPatch
) -> None:
    caption = {
        "primary_caption": "A ring",
        "alternatives": ["One", "Two"],
        "cta": "See",
        "hashtags": [],
    }
    verdict = {
        "status": "needs_review",
        "summary": "Check the stone",
        "checks": [],
        "confidence": 0.6,
    }
    post = Mock(
        side_effect=[
            chat("  text  "),
            chat(json.dumps(caption)),
            chat(json.dumps(verdict)),
            chat("[]"),
            chat("[]"),
        ]
    )
    monkeypatch.setattr(ai.httpx, "post", post)
    assert ai.generate_text("Rules", "Question") == "text"
    assert ai.generate_caption("Aurum", {}, "Ring", "ring", "gold", None) == caption
    assert (
        ai.evaluate_integrity(b"original", b"generated", "Ring", "One stone") == verdict
    )
    request = post.call_args.kwargs["json"]["messages"][1]["content"]
    assert "One stone" in request[0]["text"]
    assert len([item for item in request if item["type"] == "image_url"]) == 2
    with pytest.raises(ValueError, match="Caption response"):
        ai.generate_caption("Aurum", {}, "Ring", "ring", None, None)
    with pytest.raises(ValueError, match="Integrity response"):
        ai.evaluate_integrity(b"original", b"generated", "Ring")


@pytest.mark.parametrize(
    ("payload", "message"),
    [
        (
            {
                "output": [
                    None,
                    {
                        "type": "message",
                        "content": [None, {"type": "refusal", "refusal": "test"}],
                    },
                ]
            },
            "refused",
        ),
        ({}, "returned no text"),
        (None, "request failed"),
    ],
)
def test_ocr_failures_are_reported(
    monkeypatch: pytest.MonkeyPatch, payload: Any, message: str
) -> None:
    monkeypatch.setattr(settings, "OCR_ENABLED", True)
    monkeypatch.setattr(settings, "OCR_API_KEY", "test-key")
    post = (
        Mock(side_effect=RuntimeError("test transport error"))
        if payload is None
        else Mock(return_value=response(payload))
    )
    monkeypatch.setattr(ocr.httpx, "post", post)
    with pytest.raises(ocr.OcrError, match=message):
        ocr.extract_pdf_text(b"pdf", "book.pdf", "session")


def test_ocr_requires_credentials_and_enforces_size(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(settings, "OCR_ENABLED", True)
    monkeypatch.setattr(settings, "OCR_API_KEY", None)
    with pytest.raises(ocr.OcrError, match="not configured"):
        ocr.extract_pdf_text(b"pdf", "book.pdf", "session")
    monkeypatch.setattr(settings, "OCR_API_KEY", "test-key")
    monkeypatch.setattr(settings, "OCR_MAX_PDF_BYTES", 1)
    with pytest.raises(ocr.OcrError, match="exceeds"):
        ocr.extract_pdf_text(b"pdf", "book.pdf", "session")


@pytest.mark.parametrize(
    ("replies", "error"),
    [
        ([(200, {"id": "container"}), (200, {"id": "post"})], None),
        ([(400, {})], "rejected the media container"),
        ([(200, {})], "did not return a creation id"),
        ([(200, {"id": "container"}), (400, {})], "rejected the publish request"),
        ([(200, {"id": "container"}), (200, {})], "did not return a post id"),
    ],
)
def test_instagram_graph_adapter(
    monkeypatch: pytest.MonkeyPatch, replies: list[tuple[int, Any]], error: str | None
) -> None:
    monkeypatch.setattr(settings, "INSTAGRAM_PROVIDER", "graph")
    monkeypatch.setattr(settings, "INSTAGRAM_GRAPH_BASE", API)
    post = Mock(side_effect=[response(payload, code) for code, payload in replies])
    monkeypatch.setattr(instagram.httpx, "post", post)
    connection = SocialConnection(
        brand_id=uuid.uuid4(), external_account_id="account", access_token="synthetic"
    )
    url = "https://asset.test/jewel.png"
    if error:
        with pytest.raises(instagram.InstagramError, match=error):
            instagram.publish_image(b"image", "caption", connection, url)
    else:
        result = instagram.publish_image(b"image", "caption", connection, url)
        assert result.remote_post_id == "post"
        assert result.remote_post_url == "https://www.instagram.com/p/post"
        assert post.call_args_list[1].args[0] == API + "/account/media_publish"
        assert post.call_args_list[1].kwargs["data"]["creation_id"] == "container"
    assert post.call_args_list[0].args[0] == API + "/account/media"


def test_graph_rejects_missing_inputs_without_network(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(settings, "INSTAGRAM_PROVIDER", "graph")
    post = Mock()
    monkeypatch.setattr(instagram.httpx, "post", post)
    connection = SocialConnection(
        brand_id=uuid.uuid4(), external_account_id="account", access_token=None
    )
    with pytest.raises(instagram.InstagramError, match="missing credentials"):
        instagram.publish_image(b"image", "", connection, None)
    connection.access_token = "synthetic"
    with pytest.raises(instagram.InstagramError, match="image URL"):
        instagram.publish_image(b"image", "", connection, None)
    post.assert_not_called()


def test_s3_roundtrip_and_missing_object(monkeypatch: pytest.MonkeyPatch) -> None:
    boto = Mock()
    client = boto.client.return_value
    client.get_object.side_effect = [{"Body": io.BytesIO(b"image")}, KeyError()]
    client.generate_presigned_url.return_value = "https://asset.test/signed"
    monkeypatch.setitem(__import__("sys").modules, "boto3", boto)
    monkeypatch.setattr(settings, "STORAGE_BACKEND", "s3")
    storage.get_storage.cache_clear()
    try:
        monkeypatch.setattr(settings, "S3_BUCKET", None)
        with pytest.raises(storage.StorageError, match="S3_BUCKET"):
            storage.get_storage()
        monkeypatch.setattr(settings, "S3_BUCKET", "test-bucket")
        adapter = storage.get_storage()
        assert adapter.save("piece", b"image", "image/png").size_bytes == 5
        assert adapter.read("piece") == b"image"
        with pytest.raises(storage.StorageError, match="not found"):
            adapter.read("piece")
        assert adapter.presigned_url("piece", 12) == "https://asset.test/signed"
        client.generate_presigned_url.assert_called_once_with(
            "get_object", Params={"Bucket": "test-bucket", "Key": "piece"}, ExpiresIn=12
        )
        adapter.delete("piece")
        client.delete_object.assert_called_once_with(Bucket="test-bucket", Key="piece")
    finally:
        storage.get_storage.cache_clear()


def test_worker_queues_and_runs_both_job_types(monkeypatch: pytest.MonkeyPatch) -> None:
    pool = AsyncMock()
    monkeypatch.setattr(settings, "TASKS_EAGER", False)
    monkeypatch.setattr(tasks, "create_pool", AsyncMock(return_value=pool))
    job_id = uuid.uuid4()
    asyncio.run(tasks.enqueue_generation(job_id))
    asyncio.run(tasks.enqueue_publish(job_id))
    assert [c.args for c in pool.enqueue_job.await_args_list] == [
        ("run_generation_task", str(job_id)),
        ("publish_task", str(job_id)),
    ]
    assert pool.aclose.await_count == 2
    generation, publish = Mock(), Mock()
    monkeypatch.setattr(tasks, "run_generation", generation)
    monkeypatch.setattr(tasks, "run_publish", publish)
    asyncio.run(tasks.run_generation_task({}, str(job_id)))
    asyncio.run(tasks.publish_task({}, str(job_id)))
    assert generation.call_args.args[1] == job_id
    assert publish.call_args.args[1] == job_id


def test_prestart_can_initialize_database_again() -> None:
    runpy.run_module("app.initial_data", run_name="__main__")
