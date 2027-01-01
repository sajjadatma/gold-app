"""Optional local inference. No downloads or model deserialization from uploads."""

import hashlib
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

from app.core.config import settings

from .photo import mask


@lru_cache(maxsize=1)
def model(directory: str):
    import torch
    from transformers import AutoModel

    device = (
        "cuda"
        if torch.cuda.is_available()
        else "mps"
        if torch.backends.mps.is_available()
        else "cpu"
    )
    net = AutoModel.from_pretrained(
        directory, local_files_only=True, use_safetensors=True
    )
    if (
        net.config.patch_size != 16
        or net.config.hidden_size != 768
        or net.config.model_type != "dinov3_vit"
    ):
        raise ValueError("Expected DINOv3 ViT-B/16")
    return net.eval().to(
        device=device, dtype=torch.float16 if device == "cuda" else torch.float32
    ), device


def extract(im: Image.Image, directory: str):
    import torch

    net, device = model(directory)
    alpha = mask(im)
    if alpha:
        im = im.crop(alpha.getbbox())
    canvas = ImageOps.pad(im, (224, 224), color=(0, 0, 0, 0))
    rgb = Image.new("RGB", canvas.size, (124, 116, 104))
    rgb.paste(canvas, mask=canvas.getchannel("A"))
    x = np.asarray(rgb, dtype=np.float32) / 255
    x = (x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
    with torch.inference_mode():
        features = (
            net(
                pixel_values=torch.tensor(x, dtype=net.dtype, device=device).permute(
                    2, 0, 1
                )[None]
            )
            .last_hidden_state[0]
            .float()
            .cpu()
            .numpy()
        )
    region = (
        np.asarray(canvas.getchannel("A"))
        .reshape(14, 16, 14, 16)
        .mean((1, 3))
        .flatten()
        > 12
    )
    patches = features[-196:][region]
    if not len(patches):
        raise ValueError("empty")
    return features[0], patches.mean(0), patches, np.flatnonzero(region)


@lru_cache(maxsize=16)
def original(_digest: str, _version: str, directory: str, raw: bytes):
    from .photo import decode

    return extract(decode(raw), directory)


def normalize(x):
    return x / np.maximum(np.linalg.norm(x, axis=-1, keepdims=True), 1e-8)


def correspondence(a, b, ia, ib):
    scores = normalize(a) @ normalize(b).T
    best = scores.max(1)

    def positions(i):
        return np.stack([i // 14, i % 14], axis=1)

    delta = np.linalg.norm(positions(ia) - positions(ib[scores.argmax(1)]), axis=1)
    flags = []
    for code, indices in [
        ("POSSIBLE_LOCAL_CHANGE", ia[best < 0.65]),
        ("STRUCTURAL_SHIFT", ia[delta > 4]),
    ]:
        if len(indices):
            flags.append(
                {"code": code, "severity": "warning", "patches": indices.tolist()}
            )
    return float(best.mean()), flags


def compare(raw: bytes, out: Image.Image) -> dict:
    report = {"status": "needs_review", "findings": [], "available": False}
    directory = settings.DINO_DIRECTORY
    if not directory:
        return report
    try:
        from .photo import decode

        version = (
            f"vitb16-pad224-v1:{Path(directory, 'config.json').stat().st_mtime_ns}"
        )
        g, m, a, ia = original(hashlib.sha256(raw).hexdigest(), version, directory, raw)
        h, n, b, ib = extract(out, directory)
        if mask(decode(raw)) is None or mask(out) is None:
            return {
                **report,
                "findings": [{"code": "UNISOLATED", "severity": "warning"}],
            }
        score, flags = correspondence(a, b, ia, ib)
        return {
            "status": "needs_review",
            "available": True,
            "global_similarity": float(normalize(g) @ normalize(h)),
            "masked_similarity": float(normalize(m) @ normalize(n)),
            "local_similarity": score,
            "findings": flags,
        }
    except Exception:
        return report


def landmarks(image: Image.Image) -> tuple[np.ndarray, np.ndarray | None]:
    """Bound work and ignore the outer frame. This is not a product mask."""
    import cv2

    gray = image.convert("L")
    gray.thumbnail((512, 512))
    mask_center = np.zeros((gray.height, gray.width), dtype=np.uint8)
    x, y = gray.width // 10, gray.height // 10
    mask_center[y : gray.height - y, x : gray.width - x] = 255
    points, descriptors = cv2.SIFT_create(nfeatures=500).detectAndCompute(
        np.asarray(gray), mask_center
    )
    return np.float32([p.pt for p in points]), descriptors


def compare_cell(
    reference: tuple[np.ndarray, np.ndarray | None], cell: Image.Image
) -> dict:
    """Screen for inconsistent geometry. Never certify a reconstructed product."""
    import cv2

    points, features = reference
    target, descriptors = landmarks(cell)
    unknown = {"status": "inconclusive"}
    if (
        features is None
        or descriptors is None
        or min(len(features), len(descriptors)) < 12
    ):
        return unknown
    pairs = cv2.BFMatcher().knnMatch(features, descriptors, k=2)
    # Reject ambiguous repeated links and prevent many-to-one votes.
    matches = {
        a.trainIdx: a.queryIdx for a, b in pairs if a.distance < 0.72 * b.distance
    }
    if len(matches) < 8:
        return unknown
    src = points[list(matches.values())]
    dst = target[list(matches)]
    _, support = cv2.estimateAffinePartial2D(src, dst, ransacReprojThreshold=4)
    if support is None:
        return unknown
    aligned = dst[support.ravel().astype(bool)]
    count = len(aligned)
    # A single scale, rotation and translation should explain the visible piece.
    # A cluster on one gem or the background is insufficient evidence.
    if count < len(matches) * 0.45:
        status = "suspect"
    elif (
        count >= 8
        and count >= len(matches) * 0.75
        and np.ptp(aligned, axis=0).min() >= 48
    ):
        status = "similar"
    else:
        status = "inconclusive"
    return {"status": status, "matches": len(matches), "aligned": count}
