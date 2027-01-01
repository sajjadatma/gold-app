import base64
import uuid

from fastapi.testclient import TestClient
from sqlmodel import Session

from app.core.config import settings
from app.modules.generations.service import credit_usage
from tests.api.test_brands import _brand_url, _create_brand, _create_user_and_headers
from tests.api.test_standalone_generations import _generate, _png, _standalone_image


def logo(data: bytes, kind: str = "image/png") -> str:
    return f"data:{kind};base64," + base64.b64encode(data).decode()


def test_brand_kit_round_trip(
    client: TestClient, normal_user_token_headers: dict[str, str], db: Session
) -> None:
    headers = normal_user_token_headers
    url = _brand_url(_create_brand(client, headers)["id"])
    initial = client.get(url + "/kit", headers=headers).json()
    assert "visual_style" not in initial
    assert initial["logo_id"] is None
    values = {
        **initial,
        "primary": "#031422",
        "secondary": "#AB9876",
        "background": "#FFFEEE",
        "persian_font": "Vazirmatn",
        "english_font": "Manrope Variable",
    }
    created = client.post(
        f"{settings.API_V1_STR}/brands",
        headers=headers,
        json={"name": "زرنگار", "kit": {**values, "logo": logo(_png())}},
    )
    assert created.status_code == 200, created.text[:300]
    other = _brand_url(created.json()["id"])
    saved = client.get(other + "/kit", headers=headers).json()
    first = saved.pop("logo_id")
    values.pop("logo_id")
    assert first and saved == values
    preview = f"{other}/assets/{first}/preview"
    assert client.get(preview, headers=headers).content == _png()
    _, stranger = _create_user_and_headers(client, db)
    email, manager = _create_user_and_headers(client, db)
    assert (
        client.post(
            other + "/members",
            headers=headers,
            json={"email": email, "role": "content_manager"},
        ).status_code
        == 200
    )
    assert client.get(other + "/kit", headers=manager).status_code == 200
    assert client.patch(other, headers=manager, json={"kit": {}}).status_code == 403
    original = client.get(other + "/profile", headers=headers).json()
    assert original["status"] == "active"
    assert client.get(preview, headers=stranger).status_code == 404
    assert client.get(other + "/kit", headers=stranger).status_code == 404
    assert client.patch(other, headers=stranger, json={"kit": {}}).status_code == 404
    assert (
        client.patch(url, headers=headers, json={"kit": {"logo_id": first}}).status_code
        == 422
    )
    svg = logo(
        b'<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><circle r="5"/></svg>',
        "image/svg+xml",
    )
    updated = client.patch(
        other, headers=headers, json={"name": "زر", "kit": {**values, "logo": svg}}
    )
    assert updated.status_code == 200, updated.text[:200]
    assert updated.json()["name"] == "زر"
    current = client.get(other + "/kit", headers=headers).json()
    assert current["logo_id"] and current["logo_id"] != first
    assert (
        client.patch(
            other, headers=headers, json={"kit": {**current, "logo_id": None}}
        ).status_code
        == 200
    )
    assert client.get(other + "/kit", headers=headers).json()["logo_id"] is None
    assert client.get(preview, headers=headers).content == _png()
    frozen = client.get(f"{other}/profile/{original['id']}", headers=headers).json()
    assert frozen["profile_json"] == original["profile_json"]
    assert frozen["status"] == "archived"
    assert client.get(other + "/profile", headers=headers).json()["version"] == 3
    assert client.get(other + "/generations", headers=headers).json()["count"] == 0

    assert credit_usage(db, uuid.UUID(created.json()["id"])) == (0, 0)


def test_reject_invalid_kit(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    headers = normal_user_token_headers
    url = _brand_url(_create_brand(client, headers)["id"])
    for invalid in [
        {"primary": "bad"},
        {"secondary": "#FFF"},
        {"background": "#01234G"},
        {"persian_font": "Unknown"},
        {"english_font": "Unknown"},
        {"visual_style": "fake"},
        {"logo": logo(b"fake")},
        {"logo": logo(b"Z" * 2097153)},
        {
            "logo": logo(
                b'<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>',
                "image/svg+xml",
            )
        },
        {
            "logo": logo(
                b'<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>',
                "image/svg+xml",
            )
        },
    ]:
        assert (
            client.patch(
                url, headers=headers, json={"name": "changed", "kit": invalid}
            ).status_code
            == 422
        )
    assert client.get(url, headers=headers).json()["name"] != "changed"


def test_studio_style_is_independent_of_kit(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    headers = normal_user_token_headers
    studio = f"{settings.API_V1_STR}/brands/studio"
    brand_id = client.post(studio, headers=headers).json()["id"]
    assert client.post(studio, headers=headers).json()["id"] == brand_id
    url = _brand_url(brand_id)
    image = _standalone_image(client, headers, brand_id)
    frozen = None
    for expected in ["initial", "branded", "dramatic"]:
        payload = {"source_image_id": image}
        if expected == "branded":
            assert (
                client.patch(
                    url,
                    headers=headers,
                    json={"name": "زر", "kit": {"primary": "#AABBCC"}},
                ).status_code
                == 200
            )
        if expected == "dramatic":
            payload["style_notes"] = expected
        result = _generate(client, headers, brand_id, payload)
        assert result.status_code == 200, result.text[:300]
        assert "visual_style" not in result.json()["parameters_json"]
        if expected == "branded":
            frozen = result.json()["brand_profile_id"]
            assert frozen
            assert (
                client.patch(
                    url, headers=headers, json={"kit": {"primary": "#012345"}}
                ).status_code
                == 200
            )
            assert client.get(url + "/profile", headers=headers).json()["id"] != frozen
            assert (
                client.get(f"{url}/profile/{frozen}", headers=headers).json()[
                    "profile_json"
                ]["kit"]["primary"]
                != "#012345"
            )
            assert (
                client.get(f"{url}/generations", headers=headers).json()["count"] == 2
            )
        if expected == "dramatic":
            assert result.json()["brand_profile_id"] != frozen
            assert expected in result.json()["parameters_json"]["prompt"]
            assert "#012345" in result.json()["parameters_json"]["prompt"]
    assert "visual_style" not in client.get(url + "/kit", headers=headers).json()


def test_legacy_brand_cannot_direct_photography():
    from app.modules.brands.schemas import BrandKit
    from app.modules.generations.service import brand_direction, build_prompt

    kit = {"primary": "#AB1234", "visual_style": "dramatic"}
    assert "visual_style" not in BrandKit.model_validate(kit).model_dump()
    for profile in [
        {"kit": kit},
        {
            "photography": {"lighting": ["dramatic"]},
            "graphic_system": {"mood": "dramatic"},
            "colors": [{"hex": "#AB1234"}],
        },
    ]:
        prompt = build_prompt("campaign", profile, None, None, "soft silk")
        assert "dramatic" not in prompt and "soft silk" in prompt
        assert "#AB1234" in brand_direction(profile)
