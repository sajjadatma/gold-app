"""Local, disposable lighting and detail guides. Originals remain authoritative."""

import cv2
import numpy as np
from PIL import Image

from . import photo


def needs_retake(raw: bytes) -> bool:
    image = photo.decode(raw)
    if image.getchannel("A").getextrema()[0] < 255:
        return False  # Transparent cutouts use the existing pixel lock.
    image.thumbnail((768, 768))
    gray = np.asarray(image.convert("L"))
    if gray.max() < 12 or gray.min() > 248:
        return True
    # Require both a broad tonal range and an absence of sharp edges anywhere.
    # Smooth metal and blank backgrounds alone are not evidence of defocus.
    return bool(
        np.ptp(gray) > 25
        and cv2.Laplacian(gray, cv2.CV_32F).var() < 2.2
        and cv2.convertScaleAbs(cv2.Sobel(gray, cv2.CV_32F, 1, 0)).max() < 65
        and cv2.convertScaleAbs(cv2.Sobel(gray, cv2.CV_32F, 0, 1)).max() < 65
    )


def guides(source: Image.Image) -> dict[str, bytes]:
    """Only add useful guides. Never infer the full silhouette from a crop."""
    if source.getchannel("A").getextrema()[0] < 255:
        return {}
    im = source
    if max(source.size) > 1536:
        scale = 1536 / max(source.size)
        im = source.resize(
            tuple(max(1, round(n * scale)) for n in source.size),
            Image.Resampling.LANCZOS,
            reducing_gap=3.0,
        )
    rgb = np.asarray(im.convert("RGB"))
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    if np.ptp(gray) < 12:
        return {}
    result = {}
    # Estimate cast only from a light, nearly neutral and uniform border.
    border = np.concatenate((rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]))
    neutral = np.median(border, axis=0)
    corrected = rgb.astype(np.float32)
    if (
        neutral.min() > 140
        and neutral.max() < 250
        and 5 < np.ptp(neutral) < 38
        and border.std(axis=0).max() < 6
    ):
        corrected *= np.clip(neutral.mean() / neutral, 0.95, 1.05)

    # Apply the same bounded tone delta to all channels, keeping black and white.
    y = gray.astype(np.float32)
    level = float(y.mean())
    delta = np.clip(128 - level, -80, 80) * 0.30 if abs(level - 128) > 40 else 0
    corrected += (delta * y * (255 - y) / (128 * 128))[:, :, None]
    residual = y - cv2.GaussianBlur(y, (0, 0), 1.1)
    if np.median(np.abs(residual)) > 3:
        corrected -= (0.5 * np.clip(residual, -12, 12))[:, :, None]
    elif cv2.Laplacian(gray, cv2.CV_32F).var() < 25:
        corrected += (0.6 * np.clip(residual, -12, 12))[:, :, None]
    pixels = np.clip(np.rint(corrected), 0, 255).astype(np.uint8)
    if not np.array_equal(pixels, rgb):
        result["tone and clarity study"] = photo.png(Image.fromarray(pixels))

    # A padded bounding box of all strong edges is useful on plain backdrops.
    edges = cv2.Canny(cv2.GaussianBlur(gray, (5, 5), 1), 24, 72)
    x, y0, w, h = cv2.boundingRect(edges)
    pad = max(12, round(max(w, h) * 0.12))
    if (
        min(w, h) >= 24
        and x >= pad
        and y0 >= pad
        and x + w + pad <= im.width
        and y0 + h + pad <= im.height
        and (w + 2 * pad) * (h + 2 * pad) < im.width * im.height * 0.65
    ):
        crop = im.crop((x - pad, y0 - pad, x + w + pad, y0 + h + pad))
        result["detail crop"] = photo.png(crop)
    return result


def bracelet_width_ratio(source: Image.Image) -> float | None:
    """Approximate projected width / open length for a single straight bracelet."""
    if "A" in source.getbands() and source.getchannel("A").getextrema()[0] < 255:
        return None
    gray = source.convert("L")
    gray.thumbnail((1024, 1024))
    edges = cv2.Canny(cv2.GaussianBlur(np.asarray(gray), (5, 5), 1), 55, 130)
    joined = cv2.morphologyEx(edges, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    count, labels, stats, _ = cv2.connectedComponentsWithStats(joined)
    if count < 2:
        return None
    index = 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])
    x, y, w, h, area = stats[index]
    # Skip competing objects, cropped endpoints, loops and oblique views.
    if (
        area < 0.85 * np.count_nonzero(joined)
        or min(x, y, gray.width - x - w, gray.height - y - h) < 4
        or max(w, h) < max(200, 0.5 * max(gray.size), 5 * min(w, h))
    ):
        return None
    piece = labels[y : y + h, x : x + w] == index
    if w > h:
        piece = piece.T
    # Measure across each row, not the bounding box which includes chain drift.
    widths = piece.shape[1] - piece.argmax(axis=1) - piece[:, ::-1].argmax(axis=1)
    lo, typical, hi = np.percentile(widths, [20, 50, 80])
    if typical < 6 or hi > 1.8 * lo or piece.shape[1] > 3 * typical:
        return None
    return float(typical / len(widths))
