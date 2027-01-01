"""Offline mask inference in a dedicated environment. stdin image, stdout grayscale PNG."""

import hashlib
import sys
from pathlib import Path

import torch
from PIL import Image, ImageOps
from safetensors.torch import load_model
from torchvision import transforms

ROOT = (Path(__file__).resolve().parents[1] / ".birefnet-hr").resolve()
# ZhengPeng7/BiRefNet_HR @ 076862d288157a5a3bd2b3febeb47d0c76a042e9
FILES = {
    "birefnet.py": "2a45b4e0ece72d7c4212bca1a988e7d7e52bfe9f98ec59c58b8809c8a8b7a831",
    "BiRefNet_config.py": "e7b8c2a74f6cea6a59553d517f71d47f2c1d90e670a13416af17c25fe2f3dc52",
    "model.safetensors": "9d678bafec0b0019fbb073b7fd02f05ede25dc4b15254f23b2fb0be333200c0d",
}


@torch.inference_mode()
def main() -> None:
    for name, expected in FILES.items():
        with (ROOT / "model" / name).open("rb") as f:
            if hashlib.file_digest(f, "sha256").hexdigest() != expected:
                raise ValueError("BiRefNet HR file mismatch")
    sys.path.insert(0, str(ROOT))
    from model.birefnet import BiRefNet

    model = BiRefNet()
    load_model(model, str(ROOT / "model/model.safetensors"), strict=True)
    model.eval()
    with Image.open(sys.stdin.buffer) as source:
        image = ImageOps.exif_transpose(source).convert("RGB")
    transform = transforms.Compose(
        [
            transforms.Resize((2048, 2048)),
            transforms.ToTensor(),
            transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
        ]
    )
    prediction = model(transform(image).unsqueeze(0))[-1].sigmoid()[0, 0]
    if not torch.isfinite(prediction).all():
        raise ValueError("Invalid matte")
    mask = Image.fromarray((prediction * 255).round().byte().numpy())
    mask.resize(image.size, Image.Resampling.BILINEAR).save(sys.stdout.buffer, "PNG")


if __name__ == "__main__":
    main()
