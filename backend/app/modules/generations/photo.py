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
    # Do not infer thin metal boundaries from colour alone.
    alpha = im.getchannel("A")
    box = alpha.getbbox()
    if not box or min(box[:2]) < 1 or box[2] >= im.width or box[3] >= im.height:
        return None
    if alpha.histogram()[255] < max(16, im.width * im.height * 0.001):
        return None
    return alpha


def preserve(source: Image.Image, background: Image.Image) -> tuple[Image.Image, bool]:
    if mask(source) is None:
        raise ValueError("mask unavailable")
    layer = source.copy()
    layer.thumbnail(
        (int(background.width * 0.94), int(background.height * 0.94)),
        Image.Resampling.LANCZOS,
    )
    x, y = (
        (background.width - layer.width) // 2,
        (background.height - layer.height) // 2,
    )
    alpha = layer.getchannel("A")
    shadow = Image.new("L", background.size)
    offset = max(1, layer.height // 75)
    shadow.paste(alpha, (x, y + offset))
    shadow = shadow.filter(ImageFilter.GaussianBlur(offset)).point(lambda p: p * 0.28)
    result = background.convert("RGBA")
    result.paste((0, 0, 0, 255), mask=shadow)
    result.alpha_composite(layer, (x, y))
    protected = np.asarray(alpha) == 255
    actual = np.asarray(result.crop((x, y, x + layer.width, y + layer.height)))
    return result, bool(
        protected.any()
        and np.array_equal(actual[protected], np.asarray(layer)[protected])
    )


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
