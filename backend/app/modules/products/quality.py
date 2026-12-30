import io
from dataclasses import dataclass, field
from typing import Any

import cv2
import numpy as np
from PIL import Image, ImageFilter, ImageStat

from app.core.config import settings
from app.modules.generations.photo import mask


@dataclass
class QualityResult:
    width: int
    height: int
    status: str = "ok"
    findings: dict[str, Any] = field(default_factory=dict)


def analyze_product_image(data: bytes) -> QualityResult:
    try:
        image = Image.open(io.BytesIO(data))
        width, height = image.size
        if width * height > settings.MAX_IMAGE_PIXELS:
            raise ValueError("Image dimensions exceed the safe pixel limit")
        grayscale = image.convert("L")
    except Exception as exc:  # noqa: BLE001
        raise ValueError("Image could not be decoded") from exc

    findings: dict[str, Any] = {"isolated": mask(image.convert("RGBA")) is not None}
    warnings: list[str] = []

    if min(width, height) < settings.MIN_PHOTO_EDGE:
        warnings.append("low_resolution")
    ratio = width / max(height, 1)
    if ratio > 4 or ratio < 0.25:
        warnings.append("unusable_crop")

    # Bound OpenCV scratch memory for high-resolution uploads.
    if max(image.size) > 2048:
        image.thumbnail((2048, 2048))
    gray = np.asarray(image.convert("L"))
    alpha = np.asarray(image.convert("RGBA").getchannel("A"))
    region = alpha > 32
    if not region.any():
        raise ValueError("No visible product")
    pixels = gray[region]
    brightness = float(pixels.mean())
    lap = float(cv2.Laplacian(gray, cv2.CV_32F)[region].var())
    clip = float((pixels >= 250).mean())
    findings.update(
        laplacian=round(lap, 2),
        contrast=round(float(pixels.std()), 2),
        clipping=round(clip, 4),
        visibility=float(region.mean()),
    )
    if not region.all():
        if (
            region[0].any()
            or region[-1].any()
            or region[:, 0].any()
            or region[:, -1].any()
        ):
            warnings.append("boundary_crop")
        if clip > settings.CLIP_THRESHOLD:
            warnings.append("possible_reflection")
    # A uniform paint swatch has no edges from which to infer optical blur.
    textured = bool(pixels.max() != pixels.min())
    if textured and pixels.std() < 10:
        warnings.append("low_contrast")
    findings["brightness"] = round(brightness, 1)
    if brightness < 30:
        warnings.append("underexposed")
    elif brightness > 235:
        warnings.append("overexposed")

    edges = grayscale.filter(ImageFilter.FIND_EDGES)
    edge_variance = ImageStat.Stat(edges).stddev[0]
    findings["edge_variance"] = round(edge_variance, 1)
    if edge_variance < 8 or (textured and lap < settings.BLUR_THRESHOLD):
        warnings.append("likely_blurred")

    messages = {
        "low_resolution": "تصویر بزرگ‌تری انتخاب کنید.",
        "low_contrast": "کنتراست تصویر کم است.",
        "likely_blurred": "تصویر کمی تار است.",
        "underexposed": "نور تصویر برای تشخیص جزئیات کافی نیست.",
        "overexposed": "نور تصویر زیاد است.",
        "possible_reflection": "ممکن است بازتاب نور جزئیات محصول را پوشانده باشد.",
        "boundary_crop": "ممکن است بخشی از محصول خارج از کادر باشد.",
        "unusable_crop": "کادر تصویر را بررسی کنید.",
    }
    findings["feedback"] = [messages[k] for k in warnings] or [
        "تصویر برای تولید عکس مناسب است."
    ]
    findings["warnings"] = warnings
    return QualityResult(
        width=width,
        height=height,
        status="warning" if warnings else "ok",
        findings=findings,
    )
