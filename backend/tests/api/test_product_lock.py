"""Regression coverage for mandatory compositing and content-addressed cutouts."""

import uuid
from concurrent.futures import ThreadPoolExecutor

import pytest
from PIL import Image, ImageDraw
from sqlmodel import Session

from app.core.db import engine
from app.modules.generations import cutout, photo, service, smart
from tests.api.test_standalone_generations import _brand, _standalone_image


def test_isolated_cache_and_concurrent_misses(monkeypatch):
    calls = []
    raw = photo.png(Image.new("RGB", (256, 256), "white"))
    brand = uuid.uuid4()

    def infer(data):
        calls.append(data)
        matte = Image.new("L", (256, 256))
        ImageDraw.Draw(matte).rectangle((40, 40, 100, 100), fill=255)
        return photo.png(matte)

    monkeypatch.setattr(cutout, "infer", infer)

    def run(owner):
        return cutout.apply(owner, raw, photo.decode(raw))

    with ThreadPoolExecutor(2) as pool:
        keys = list(pool.map(run, [brand, brand]))
    assert keys[0] == keys[1] == run(brand) and calls == [raw]
    assert run(uuid.uuid4()) != keys[0] and calls == [raw, raw]


@pytest.mark.parametrize("bad", ["empty", "full", "broken", "unavailable"])
def test_no_reconstruction_on_mask_failure(
    client, normal_user_token_headers, monkeypatch, bad
):
    h = normal_user_token_headers
    brand = _brand(client, h)

    def infer(raw):
        if bad == "unavailable":
            raise OSError()
        if bad == "broken":
            return b"invalid"
        return photo.png(
            Image.new("L", photo.decode(raw).size, 255 if bad == "full" else 0)
        )

    monkeypatch.setattr(cutout, "infer", infer)
    monkeypatch.setattr(
        service, "generate_image", lambda *_: pytest.fail("Never generate on failure")
    )
    response = client.post(
        f"/api/v1/brands/{brand}/generations",
        headers=h,
        json={
            "source_image_id": _standalone_image(client, h, brand),
            "smart": {"action": "start", "style": "studio"},
            "client_request_id": str(uuid.uuid4()),
            "quoted_units": 2,
        },
    )
    assert response.json()["status"] == "failed"
    assert not response.json()["assets"]
    with Session(engine) as session:
        assert service.credit_usage(session, uuid.UUID(brand)) == (0, 0)


def test_backgrounds_only_across_batches_and_edits(
    client, normal_user_token_headers, monkeypatch
):
    h = normal_user_token_headers
    brand = _brand(client, h)
    source = _standalone_image(client, h, brand)
    root = f"/api/v1/brands/{brand}/generations"
    calls = []
    masks = []
    plate = photo.png(Image.new("RGB", (2048, 2048), "#566878"))

    def infer(raw):
        masks.append(raw)
        matte = Image.new("L", (900, 900))
        draw = ImageDraw.Draw(matte)
        for i in range(11):
            top = 50 + i * 70
            draw.rounded_rectangle(
                (410, top, 490, top + 78), radius=15, outline=255, width=10
            )
        return photo.png(matte)

    def generate(prompt, refs, _ratio):
        assert "Backgrounds only" in prompt
        calls.append(refs)
        return plate

    monkeypatch.setattr(cutout, "infer", infer)
    monkeypatch.setattr(service, "generate_image", generate)

    def post(plan, cost, **extra):
        r = client.post(
            root,
            headers=h,
            json={
                "source_image_id": source,
                "client_request_id": str(uuid.uuid4()),
                "smart": plan,
                "quoted_units": cost,
                **extra,
            },
        )
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["status"] == "completed", data
        assert data["parameters_json"]["strategy"] == "lock"
        assert (
            data["assets"][0]["integrity_findings_json"]["fidelity"]["method"]
            == "opaque_pixels"
        )
        return data

    start = {"action": "start", "style": "studio"}
    batch = post(start, 2)
    post(dict(start, style="velvet"), 2)
    cell = {"batch_id": batch["id"], "cell": 3}
    post(dict(cell, action="similar"), 2)
    final = post(dict(cell, action="final"), 1)
    post(
        dict(cell, action="edit", edit_from=final["id"]),
        1,
        edit_instruction="warm light",
    )
    assert len(masks) == 1
    assert calls[:4] == [[], [], [smart.crop(plate, 3)], [smart.crop(plate, 3)]]
    assert len(calls[4]) == 1
    assert photo.decode(calls[4][0]).convert("RGB").getextrema() == (
        (86, 86),
        (104, 104),
        (120, 120),
    )
    original = photo.decode(masks[0])
    cutout.apply(uuid.UUID(brand), masks[0], original)
    for item in [batch, final]:
        asset = item["assets"][0]["id"]
        image = photo.decode(
            client.get(f"{root}/assets/{asset}/download", headers=h).content
        )
        for tile in (
            [smart.tile(image, i) for i in range(9)] if item is batch else [image]
        ):
            photo.verify_cutout(original, tile)
    assert len(masks) == 1
    blocked = client.post(
        root,
        headers=h,
        json={
            "source_image_id": source,
            "smart": {"action": "start", "style": "model", "category": "ring"},
            "client_request_id": str(uuid.uuid4()),
            "quoted_units": 2,
        },
    )
    assert blocked.status_code == 400
    assert len(calls) == 5
