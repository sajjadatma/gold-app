"""Server-only Kie Market API. Never retry a createTask POST."""

import io
import json
import logging
import math
import time
import uuid
from collections.abc import Callable
from datetime import UTC, datetime
from threading import Lock
from typing import Any
from urllib.parse import urlsplit

import httpx
from PIL import Image, ImageOps

from app.core.config import settings


class KieError(Exception):
    pass


class Busy(KieError):
    pass


logger = logging.getLogger(__name__)

VISION = "/codex/v1/responses"
VISION_MODEL = "gpt-6-1-terra"


def call(path: str, **kwargs: Any) -> Any:
    if not settings.KIE_API_KEY:
        raise KieError("credentials")
    base = "https://kieai.redpandaai.co" if "files" in kwargs else "https://api.kie.ai"
    stage = "vision" if path == VISION else "upload" if "files" in kwargs else "market"
    try:
        response = httpx.request(
            "POST" if "json" in kwargs or "files" in kwargs else "GET",
            base + path,
            headers={"Authorization": f"Bearer {settings.KIE_API_KEY}"},
            timeout=90
            if path == VISION
            else 5
            if path == "/api/v1/chat/credit"
            else 25,
            follow_redirects=False,
            **kwargs,
        )
        if not response.is_success:
            logger.warning("Kie stage=%s http=%d", stage, response.status_code)
        if response.status_code == 429:
            raise Busy()
        body = response.json()
        if body.get("code", 200) != 200:
            code = body.get("code")
            logger.warning(
                "Kie stage=%s code=%s",
                stage,
                code if isinstance(code, int) else "invalid",
            )
        if body.get("code") == 429:
            raise Busy()
        if path == VISION and response.is_success and body.get("code", 200) == 200:
            return body.get("data", body)
        if not response.is_success or body.get("code") != 200:
            raise KieError("rejected")
        return body["data"]
    except (httpx.HTTPError, ValueError, KeyError, AttributeError) as exc:
        logger.warning("Kie stage=%s error=%s", stage, type(exc).__name__)
        raise KieError("unavailable") from None


def checked(url: str) -> str:
    u = urlsplit(url)
    if u.scheme != "https" or u.netloc not in settings.KIE_OUTPUT_HOSTS or "\\" in url:
        raise KieError("unsafe result")
    return url


def upload(raw: bytes) -> str:
    with Image.open(io.BytesIO(raw)) as image:
        if image.width * image.height > settings.MAX_IMAGE_PIXELS:
            raise KieError("size")
        out = io.BytesIO()
        ImageOps.exif_transpose(image).convert("RGBA").save(out, "PNG")
    if out.tell() > settings.MAX_IMAGE_BYTES:
        raise KieError("size")
    name = f"{uuid.uuid4().hex}.png"
    data = call(
        "/api/file-stream-upload",
        files={"file": (name, out.getvalue(), "image/png")},
        data={"uploadPath": "studio", "fileName": name},
    )
    return checked(data["downloadUrl"])


def provider_ratio(model: str, ratio: str) -> str:
    # GPT Image 2.5 has no 4:5 format. Crop its 3:4 result locally.
    return "3:4" if model.startswith("gpt-image-2-5-") and ratio == "4:5" else ratio


def submit(
    model: str,
    prompt: str,
    sources: list[bytes],
    ratio: str,
    resolution: str,
    *,
    before_submit: Callable[[], bool] | None = None,
) -> str | None:
    params: dict[str, Any] = {
        "prompt": prompt,
        "aspect_ratio": provider_ratio(model, ratio),
        "resolution": resolution,
    }
    if sources:
        params["image_input" if model == "nano-banana-3" else "input_urls"] = [
            upload(x) for x in sources
        ]
    if before_submit is not None and not before_submit():
        return None
    task = call("/api/v1/jobs/createTask", json={"model": model, "input": params})[
        "taskId"
    ]
    if not isinstance(task, str) or not task:
        raise KieError("task")
    return task


def poll(task: str) -> bytes | int | None:
    data = call("/api/v1/jobs/recordInfo", params={"taskId": task})
    if data.get("taskId", task) != task:
        raise KieError("unexpected task")
    if data["state"] == "fail":
        raise KieError("failed")
    if data["state"] != "success":
        value = data.get("progress")
        return (
            min(99, int(value))
            if type(value) in (float, int) and 0 <= value <= 100
            else None
        )
    url = checked(json.loads(data["resultJson"])["resultUrls"][0])
    buf = bytearray()
    with httpx.stream(
        "GET",
        url,
        follow_redirects=False,
        timeout=25,
        headers={"Accept-Encoding": "identity"},
    ) as response:
        if (
            response.status_code != 200
            or response.headers.get("content-encoding", "identity") != "identity"
        ):
            raise KieError("download")
        for chunk in response.iter_bytes(65536):
            buf.extend(chunk)
            if len(buf) > settings.MAX_IMAGE_BYTES:
                raise KieError("size")
    return bytes(buf)


_cache: dict[str, Any] = {}


_balance_lock = Lock()


def balance() -> dict[str, Any]:
    with _balance_lock:
        return _read_balance()


def _read_balance() -> dict[str, Any]:
    if time.monotonic() >= _cache.get("until", 0):
        try:
            raw = call("/api/v1/chat/credit")
            if isinstance(raw, bool):
                raise ValueError
            value = float(raw)
            if not math.isfinite(value):
                raise ValueError
            _cache.update(
                balance=value,
                refreshed=datetime.now(UTC),
                low=value < settings.KIE_LOW_BALANCE,
                available=True,
            )
        except KieError, TypeError, ValueError, OverflowError:
            _cache.clear()
            _cache.update(available=False)
        _cache["until"] = time.monotonic() + (30 if _cache["available"] else 5)
    return {k: v for k, v in _cache.items() if k != "until"}


def vision(instruction: str, images: list[bytes], schema: dict[str, Any]) -> str:
    content = [{"type": "input_text", "text": instruction}]
    for i, raw in enumerate(images, 1):
        content.extend(
            [
                {"type": "input_text", "text": f"Image {i}"},
                {"type": "input_image", "image_url": upload(raw)},
            ]
        )
    body = call(
        VISION,
        json={
            "model": VISION_MODEL,
            "text": {
                "format": {
                    "type": "json_schema",
                    "name": "product_vision",
                    "strict": True,
                    "schema": schema,
                }
            },
            "stream": False,
            "input": [{"role": "user", "content": content}],
            "reasoning": {"effort": "medium"},
        },
    )
    try:
        if body["status"] != "completed":
            logger.warning("Terra response incomplete images=%d", len(images))
            raise KieError("incomplete review")
        (message,) = [item for item in body["output"] if item["type"] == "message"]
        (part,) = message["content"]
        if (
            message.get("status") != "completed"
            or part["type"] != "output_text"
            or not isinstance(part["text"], str)
        ):
            logger.warning("Terra response invalid message images=%d", len(images))
            raise KieError("invalid review")
        return part["text"].strip().removeprefix("```json").removesuffix("```").strip()
    except (KeyError, TypeError, ValueError, AttributeError) as exc:
        logger.warning(
            "Terra response structure error=%s images=%d",
            type(exc).__name__,
            len(images),
        )
        raise KieError("invalid review") from None
