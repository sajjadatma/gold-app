"""No analysis route may transmit an original to an external service."""

import pytest

from app.providers import kie
from tests.api.test_standalone_generations import _brand, _standalone_image


@pytest.mark.parametrize("method,suffix", [("GET", "quality"), ("POST", "analysis")])
def test_input_analysis_routes_removed(
    client, normal_user_token_headers, monkeypatch, method, suffix
):
    def reject_upload(_raw):
        pytest.fail("Unexpected external upload")

    monkeypatch.setattr(kie, "upload", reject_upload)
    h = normal_user_token_headers
    brand = _brand(client, h)
    image = _standalone_image(client, h, brand)
    path = f"/api/v1/brands/{brand}"
    assert (
        client.request(method, f"{path}/images/{image}/{suffix}", headers=h).status_code
        == 404
    )
    assert client.get(f"{path}/generations", headers=h).json()["count"] == 0
