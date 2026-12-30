import io
import uuid

from PIL import Image
from sqlmodel import Session

from app.core.db import engine
from app.modules.products import quality
from app.modules.products.models import ProductImage
from tests.api.test_products import _brand, _png, _product


def test_original_not_scored_during_upload_replace_or_generation(
    client, normal_user_token_headers, monkeypatch
):
    h = normal_user_token_headers
    b = _brand(client, h)
    p = _product(client, h, b)
    base = f"/api/v1/brands/{b}"
    original = quality.analyze_product_image
    analyzed = []

    def track(raw):
        analyzed.append(raw)
        return original(raw)

    monkeypatch.setattr(quality, "analyze_product_image", track)

    def upload(path, raw):
        response = client.post(
            path, headers=h, files={"file": ("test.png", raw, "image/png")}
        )
        assert response.status_code == 200
        return response.json()

    source = _png((100, 80))
    image = upload(base + "/images", source)
    assert "quality_status" not in image and "quality_findings_json" not in image
    with Session(engine) as session:
        row = session.get(ProductImage, uuid.UUID(image["id"]))
        assert row.quality_findings_json == {} and row.quality_status == "unchecked"
    path = base + "/products/" + p["id"] + "/images"
    first = upload(path, _png((22, 22)))["images"][0]
    buf = io.BytesIO()
    Image.new("RGBA", (30, 200), (0, 0, 0, 0)).save(buf, "PNG")
    replacement = upload(path + "/" + first["id"] + "/replace", buf.getvalue())
    assert any(i["width"] == 30 and not i["retired"] for i in replacement["images"])
    assert not analyzed
    result = client.post(
        base + "/generations", headers=h, json={"source_image_id": image["id"]}
    ).json()
    assert result["status"] == "completed"
    assert "feedback" not in result["parameters_json"]
    assert analyzed and source not in analyzed


def test_invalid_photo_still_rejected(client, normal_user_token_headers):
    h = normal_user_token_headers
    path = f"/api/v1/brands/{_brand(client, h)}/images"
    response = client.post(
        path, headers=h, files={"file": ("bad.png", _png((32, 32))[:30], "image/png")}
    )
    assert response.status_code == 400
