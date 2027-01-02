"""Offline comparison only. Never use these raw scores as authenticity decisions."""

import argparse
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

from app.modules.generations import fidelity, photo, smart


def chain(links: int, background: str = "ivory") -> Image.Image:
    """Synthetic control with the same framing and a known link count."""
    image = Image.new("RGBA", (512, 768), background)
    draw = ImageDraw.Draw(image)
    for index in range(links):
        top = 54 + index * 58
        draw.rounded_rectangle(
            (234, top, 278, top + 70),
            radius=12,
            outline="#b77c25" if index % 3 else "#573822",
            width=7,
        )
    return image


def scores(ref, candidate):
    g, m, a, ia = ref
    h, n, b, ib = candidate
    forward, flags = fidelity.correspondence(a, b, ia, ib)
    reverse, _ = fidelity.correspondence(b, a, ib, ia)
    return {
        "global": float(fidelity.normalize(g) @ fidelity.normalize(h)),
        "mean_patch": float(fidelity.normalize(m) @ fidelity.normalize(n)),
        "forward": forward,
        "reverse": reverse,
        "weak_matches": sum(
            len(f["patches"]) for f in flags if f["code"] == "POSSIBLE_LOCAL_CHANGE"
        ),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--source", type=Path)
    parser.add_argument("--grid", action="append", type=Path, default=[])
    parser.add_argument("--final", action="append", type=Path, default=[])
    args = parser.parse_args()
    if (args.grid or args.final) and not args.source:
        parser.error("Provide the matching --source for all candidates")

    def extract(image):
        return fidelity.extract(image, str(args.directory.resolve(strict=True)))

    baseline = extract(chain(11))
    output = {
        "controls": {
            name: scores(baseline, extract(image))
            for name, image in [
                ("same", chain(11)),
                ("missing", chain(10)),
                ("extra", chain(12)),
                ("background", chain(11, "#492921")),
            ]
        }
    }
    # Give the model a perfect foreground mask as a separate control.
    isolated = extract(chain(11, "#00000000"))
    output["isolated"] = {
        str(n): scores(isolated, extract(chain(n, "#00000000"))) for n in (10, 11, 12)
    }
    if args.source:
        ref = extract(photo.decode(args.source.read_bytes()))
        output["grids"] = []
        for path in args.grid:
            sheet = photo.decode(path.read_bytes())
            output["grids"].append(
                [scores(ref, extract(smart.tile(sheet, i))) for i in range(9)]
            )
        output["finals"] = [
            scores(ref, extract(photo.decode(path.read_bytes()))) for path in args.final
        ]
    json.dump(output, sys.stdout, allow_nan=False)


if __name__ == "__main__":
    main()
