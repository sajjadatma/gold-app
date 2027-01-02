import uuid

import numpy as np
import pytest
from PIL import Image, ImageDraw, ImageFilter
from sqlmodel import Session

from app.core.db import engine
from app.modules.generations import photo, reference, service, smart
from tests.api.test_smart import fixture
from tests.api.test_standalone_generations import _brand, _standalone_image


def ring(bg=220):
    image = Image.new("RGBA", (900, 900), (bg, bg, bg))
    ImageDraw.Draw(image).ellipse(
        (325, 325, 575, 575), outline=(178, 116, 46), width=24
    )
    return image


@pytest.mark.parametrize("bg", [39, 220])
def test_light_and_crop(bg):
    im = ring(bg)
    before = im.tobytes()
    guides = reference.guides(im)
    assert im.tobytes() == before
    pixel = photo.decode(guides["tone and clarity study"]).getpixel((0, 0))
    assert abs(pixel[0] - 128) < abs(bg - 128)
    assert len(set(pixel[:3])) == 1
    crop = photo.decode(guides["detail crop"])
    assert 251 < crop.width < 450
    assert np.count_nonzero(np.asarray(crop)[:, :, 0] == 178) == np.count_nonzero(
        np.asarray(im)[:, :, 0] == 178
    )
    assert not reference.needs_retake(photo.png(im))


def test_noise_cast_and_blur():
    cast = ring()
    ImageDraw.Draw(cast).rectangle((0, 0, 899, 899), outline=(225, 214, 200), width=10)
    corrected = photo.decode(reference.guides(cast)["tone and clarity study"])
    assert np.ptp(corrected.getpixel((0, 0))[:3]) < 25
    noise = np.random.default_rng(123).normal(128, 10, (512, 512)).astype(np.uint8)
    noisy = Image.fromarray(noise).convert("RGBA")
    clean = photo.decode(reference.guides(noisy)["tone and clarity study"])
    assert np.asarray(clean.convert("L")).std() < noise.std()
    mild = ring().filter(ImageFilter.GaussianBlur(2))
    assert not reference.needs_retake(photo.png(mild))
    sharp = photo.decode(reference.guides(mild)["tone and clarity study"])
    assert (
        np.diff(np.asarray(sharp.convert("L"), dtype=float)[450]).max()
        > np.diff(np.asarray(mild.convert("L"), dtype=float)[450]).max()
    )
    assert reference.needs_retake(
        photo.png(ring().filter(ImageFilter.GaussianBlur(12)))
    )


def test_retake_before_charge(client, normal_user_token_headers, monkeypatch):
    h = normal_user_token_headers
    b = _brand(client, h)
    root = f"/api/v1/brands/{b}"
    raw = photo.png(ring().filter(ImageFilter.GaussianBlur(12)))
    source = client.post(
        root + "/images", headers=h, files={"file": ("blur.png", raw, "image/png")}
    ).json()["id"]
    monkeypatch.setattr(
        service, "generate_image", lambda *_: pytest.fail("Unexpected generation")
    )
    response = client.post(
        root + "/generations",
        headers=h,
        json={
            "source_image_id": source,
            "client_request_id": str(uuid.uuid4()),
            "quoted_units": 2,
            "smart": {"action": "start", "style": "studio"},
        },
    )
    assert response.status_code == 422 and "sharper" in response.text
    with Session(engine) as db:
        assert service.credit_usage(db, uuid.UUID(b)) == (0, 0)


def test_reference_order(client, normal_user_token_headers, monkeypatch):
    h = normal_user_token_headers
    b = _brand(client, h)
    root = f"/api/v1/brands/{b}"
    raw = photo.png(ring())
    source = client.post(
        root + "/images", headers=h, files={"file": ("ring.png", raw, "image/png")}
    ).json()["id"]
    side = _standalone_image(client, h, b)
    seen = []
    sheet = fixture(2048)

    def generate(prompt, sources, _aspect):
        seen.append((prompt, sources))
        return sheet if len(seen) == 1 else fixture(1024)

    monkeypatch.setattr(service, "generate_image", generate)

    def post(plan, cost, **kwargs):
        response = client.post(
            root + "/generations",
            headers=h,
            json={
                "smart": plan,
                "client_request_id": str(uuid.uuid4()),
                "quoted_units": cost,
                **kwargs,
            },
        )
        assert response.status_code == 200, response.text
        return response.json()

    batch = post(
        {"action": "start", "style": "studio", "category": "bracelet"},
        2,
        source_image_id=source,
        additional_image_ids=[side],
    )
    assert batch["status"] == "completed"
    assert [
        row["view"]
        for row in batch["assets"][0]["integrity_findings_json"]["fidelity"]["cells"]
    ] == [0, 1, 0, 1, 0, 1, 0, 1, 0]
    result = post({"action": "final", "batch_id": batch["id"], "cell": 3}, 1)
    assert result["status"] == "completed"
    for prompt, images in seen:
        assert images[0] == raw and images[2:4] == list(
            reference.guides(ring()).values()
        )
        assert (
            "Reference 3 is a tone" in prompt
            and "Reference 4 is a detail crop" in prompt
        )
        assert "exact link count" in prompt
    assert len(seen) == 2 and len(seen[0][1]) == 4
    assert seen[1][1][:4] == seen[0][1]
    assert "Reference 5 is a generated scene guide" in seen[1][0]
    assert "angle of original 2" in seen[1][0]
    assert photo.decode(seen[1][1][4]).getchannel("R").getextrema() == (75, 75)
    assert smart.model("final") == "nano-banana-3"
