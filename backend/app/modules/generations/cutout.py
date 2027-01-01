"""Private per-brand product mattes. Only this worker writes the cache."""

import hashlib
import subprocess
import uuid
from pathlib import Path
from threading import Lock

from PIL import Image

from app.providers.ai import AIProviderError
from app.providers.storage import ObjectMissing, StorageError, get_storage

from . import photo

_BACKEND = Path(__file__).resolve().parents[3]
_RUNTIME = _BACKEND / ".birefnet-hr"
# Worker jobs use threads. Serialize inference to avoid duplicate misses and memory spikes.
_inference = Lock()


def infer(raw: bytes) -> bytes:
    return subprocess.run(
        [
            str(_RUNTIME / "venv/bin/python"),
            "-I",
            str(_BACKEND / "scripts/birefnet_hr.py"),
        ],
        env={
            "HF_HOME": str(_RUNTIME / "cache"),
            "HF_HUB_OFFLINE": "1",
            "PATH": "/usr/bin:/bin",
        },
        input=raw,
        stdout=subprocess.PIPE,
        check=True,
        timeout=240,
    ).stdout


def apply(
    brand: uuid.UUID, raw: bytes, source: Image.Image, previous: str | None = None
) -> str:
    key = f"brands/{brand}/masks/birefnet-hr-v1/{hashlib.sha256(raw).hexdigest()}.png"
    if previous and "/masks/birefnet-hr-v1/" in previous and previous != key:
        raise AIProviderError("Product cutout unavailable")
    try:
        storage = get_storage()
        with _inference:
            try:
                data = storage.read(key)
            except ObjectMissing:
                if previous == key:
                    raise
                # An explicit transparent cutout is already a mask. Never
                # reinterpret it or discard a transparent hole in the product.
                channel = source.getchannel("A")
                data = (
                    photo.png(channel) if channel.getextrema()[0] < 255 else infer(raw)
                )
                if photo.decode(data).size != source.size:
                    raise ValueError("Invalid dimensions")
                storage.save(key, data, "image/png")
        alpha = photo.decode(data).convert("L")
        if alpha.size != source.size:
            raise ValueError("Invalid dimensions")
        source.putalpha(alpha)
        if photo.mask(source) is None:
            raise AIProviderError("Product cutout incomplete")
        return key
    except (OSError, ValueError, StorageError, subprocess.SubprocessError) as exc:
        raise AIProviderError("Product cutout unavailable") from exc
