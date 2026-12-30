"""Run from backend via python -m scripts.evaluate_studio [transparent.png ...]."""

import json
import sys
import time
from pathlib import Path

from PIL import Image, ImageDraw

from app.modules.generations import fidelity, photo
from app.modules.products.quality import analyze_product_image


def evaluate(im: Image.Image):
    t = time.perf_counter()
    raw = photo.png(im)
    quality = analyze_product_image(raw)
    result = {"size": im.size, "warnings": quality.findings["warnings"]}
    if (alpha := photo.mask(im)) is not None:
        bg = Image.new("RGBA", im.size, "ivory")
        _, ok = photo.preserve(im, bg)
        altered = im.copy()
        box = alpha.getbbox()
        assert box
        left, top, right, bottom = box
        altered.paste((0, 0, 0, 0), (left, top, (right + left) // 2, bottom))
        result.update(
            lock_verified=ok,
            baseline=fidelity.compare(raw, im),
            modified=fidelity.compare(raw, altered),
        )
    result["elapsed_ms"] = round((time.perf_counter() - t) * 1000, 1)
    sys.stdout.write(json.dumps(result) + "\n")


if __name__ == "__main__":
    if len(sys.argv) == 1:
        ring = Image.new("RGBA", (1024, 1024))
        ImageDraw.Draw(ring).ellipse((120, 120, 904, 904), outline="gold", width=12)
        evaluate(ring)
    for path in sys.argv[1:]:
        evaluate(photo.decode(Path(path).read_bytes()))
