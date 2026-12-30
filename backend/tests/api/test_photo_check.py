import uuid

from sqlmodel import Session

from app.core.db import engine
from app.modules.products.models import ProductImage
from tests.api.test_standalone_generations import _brand, _standalone_image


def test_private_free_photo_check(
    client, normal_user_token_headers, superuser_token_headers
):
    h = normal_user_token_headers
    brand = _brand(client, h)
    other = _brand(client, superuser_token_headers)
    image = _standalone_image(client, h, brand)
    path = f"/api/v1/brands/{brand}/images/{image}/quality"
    result = client.get(path, headers=h)
    assert result.status_code == 200
    assert result.json()["width"] == 900 and result.json()["isolated"] is False
    assert (
        client.get(
            path.replace(brand, other), headers=superuser_token_headers
        ).status_code
        == 404
    )
    with Session(engine) as session:
        row = session.get(ProductImage, uuid.UUID(image))
        row.quality_findings_json = {}
        session.add(row)
        session.commit()
    assert client.get(path, headers=h).json() == result.json()
    assert (
        client.get(f"/api/v1/brands/{brand}/generations", headers=h).json()["count"]
        == 0
    )
