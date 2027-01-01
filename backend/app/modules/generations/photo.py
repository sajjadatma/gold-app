import hashlib
import io
import uuid

import numpy as np
from PIL import Image, ImageFilter, ImageOps

from app.core.config import settings
from app.providers.storage import get_storage


def decode(raw: bytes) -> Image.Image:
    if len(raw) > settings.MAX_IMAGE_BYTES:
        raise ValueError("size")
    with Image.open(io.BytesIO(raw)) as im:
        if (
            im.format not in {"JPEG", "PNG", "WEBP"}
            or im.width * im.height > settings.MAX_IMAGE_PIXELS
            or getattr(im, "is_animated", False)
        ):
            raise ValueError("unsafe image")
        return ImageOps.exif_transpose(im).convert("RGBA")


def png(im: Image.Image) -> bytes:
    buf = io.BytesIO()
    im.save(buf, "PNG")
    return buf.getvalue()


def mask(im: Image.Image) -> Image.Image | None:
    # Ignore only barely visible probability noise at the frame boundary.
    alpha = im.getchannel("A")
    box = alpha.point(lambda v: 255 if v >= 8 else 0).getbbox()
    if not box or min(box[:2]) < 1 or box[2] >= im.width or box[3] >= im.height:
        return None
    if alpha.histogram()[255] < max(16, im.width * im.height * 0.001):
        return None
    return alpha


def preserve(source: Image.Image, background: Image.Image) -> tuple[Image.Image, bool]:
    if mask(source) is None:
        raise ValueError("mask unavailable")
    layer, x, y = _placement(source, background)
    alpha = layer.getchannel("A")
    shadow = Image.new("L", background.size)
    offset = max(1, max(layer.size) // 140)
    shadow.paste(alpha, (x, y + offset))
    result = background.convert("RGBA")
    # Soft colour reflected onto the surface, behind the contact shadow.
    spill = Image.new("L", background.size)
    spill.paste(alpha, (x, y))
    spill = spill.filter(ImageFilter.GaussianBlur(offset * 2)).point(lambda p: p * 0.12)
    result.paste(
        layer.resize((1, 1), Image.Resampling.BOX).convert("RGB").getpixel((0, 0))
        + (255,),
        mask=spill,
    )
    shadow = shadow.filter(ImageFilter.GaussianBlur(offset)).point(lambda p: p * 0.32)
    result.paste((0, 0, 0, 255), mask=shadow)
    result.alpha_composite(layer, (x, y))
    return result, _matches(layer, result, x, y)


def _placement(
    source: Image.Image, background: Image.Image
) -> tuple[Image.Image, int, int]:
    layer = source.copy()
    layer.thumbnail(
        (int(background.width * 0.94), int(background.height * 0.94)),
        Image.Resampling.LANCZOS,
    )
    x, y = (
        (background.width - layer.width) // 2,
        (background.height - layer.height) // 2,
    )
    return layer, x, y


def _matches(layer: Image.Image, result: Image.Image, x: int, y: int) -> bool:
    alpha = layer.getchannel("A")
    protected = np.asarray(alpha) == 255
    actual = np.asarray(result.crop((x, y, x + layer.width, y + layer.height)))
    return bool(
        protected.any()
        and np.array_equal(actual[protected], np.asarray(layer)[protected])
    )


def verify_cutout(source: Image.Image, cell: Image.Image, inset: int = 0) -> None:
    layer, x, y = _placement(source, cell)
    if inset:
        left, top, right, bottom = layer.getchannel("A").getbbox() or (0, 0, 0, 0)
        if (
            min(x + left, y + top, cell.width - x - right, cell.height - y - bottom)
            < inset
        ):
            raise ValueError("Crop would clip the product")
    if not _matches(layer, cell, x, y):
        raise ValueError("Product pixels changed after cropping")


def preserve_grid(source: Image.Image, background: Image.Image) -> Image.Image:
    """Composite separately using the same rounded thirds as the Smart picker."""
    if background.width != background.height:
        raise ValueError("Invalid grid")
    result = background.convert("RGBA")
    edges = [round(i * result.width / 3) for i in range(4)]
    for row in range(3):
        for col in range(3):
            box = (edges[col], edges[row], edges[col + 1], edges[row + 1])
            tile, verified = preserve(source, background.crop(box))
            if not verified:
                raise ValueError("Product pixels changed")
            result.paste(tile, box)
    return result


def store_mask(brand: uuid.UUID, raw: bytes, alpha: Image.Image) -> str:
    key = f"brands/{brand}/masks/{hashlib.sha256(raw).hexdigest()}.png"
    get_storage().save(key, png(alpha), "image/png")
    return key


def cells(image: Image.Image, count: int) -> list[Image.Image]:
    if count not in (4, 6, 10):
        raise ValueError("layout")
    cols = count // 2
    w, h = image.width // cols, image.height // 2
    if min(w, h) < 256:
        raise ValueError("small cells")
    gray = np.asarray(image.convert("L"))
    for axis, n, step in [(gray, cols, w), (gray.T, 2, h)]:
        for i in range(1, n):
            if axis[:, step * i - 1 : step * i + 1].min() < 245:
                raise ValueError("unconfirmed divider")
    result = []
    for y in (0, h):
        for x in range(0, cols * w, w):
            tile = image.crop((x + 3, y + 3, x + w - 3, y + h - 3))
            if np.std(np.asarray(tile.convert("L"))) < 5:
                raise ValueError("empty cell")
            result.append(tile)
    return result


def adjust(raw: bytes, values: dict[str, int | str]) -> Image.Image:
    """Crop in source pixels, keeping the uncropped parent intact."""
    from .schemas import PhotoAdjustments

    a = PhotoAdjustments.model_validate(values)
    im = decode(raw).convert("RGB")
    w, h = im.size
    rw, rh = map(int, a.ratio.split(":"))
    scale = min(w / rw, h / rh) * 100 / a.zoom
    cw, ch = round(scale * rw), round(scale * rh)
    x, y = round((w - cw) * a.x / 100), round((h - ch) * a.y / 100)
    im = im.crop((x, y, x + cw, y + ch))
    if a.sharpness:
        im = im.filter(
            ImageFilter.UnsharpMask(radius=1, percent=a.sharpness, threshold=0)
        )
    rgb = np.asarray(im, dtype=np.float32)
    gray = rgb @ np.array([0.213, 0.715, 0.072], dtype=np.float32)
    rgb += (rgb - gray[:, :, None]) * (a.saturation / 100)
    rgb = (rgb - 127.5) * (1 + a.contrast / 100) + 127.5 + a.brightness
    rgb[:, :, 0] += a.warmth / 2
    rgb[:, :, 2] -= a.warmth / 2
    return Image.fromarray(np.clip(np.rint(rgb), 0, 255).astype(np.uint8))
