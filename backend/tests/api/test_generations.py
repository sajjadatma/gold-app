import io
import threading
import uuid

from fastapi.testclient import TestClient
from PIL import Image
from sqlmodel import Session

from app.core.config import settings
from app.core.db import engine
from app.main import app
from app.modules.generations.models import GenerationRequest
from tests.utils.user import authentication_token_from_email
from tests.utils.utils import random_email


def _png(color: tuple[int, int, int] = (170, 140, 100)) -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", (900, 900), color).save(buffer, format="PNG")
    return buffer.getvalue()


def _brand(
    client: TestClient, headers: dict[str, str], name: str = "Studio Brand"
) -> str:
    response = client.post(
        f"{settings.API_V1_STR}/brands", headers=headers, json={"name": name}
    )
    assert response.status_code == 200
    return response.json()["id"]


def _activate_profile(
    client: TestClient, headers: dict[str, str], brand_id: str
) -> None:
    upload = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/imports",
        headers=headers,
        files=[("files", ("hero.png", _png(), "image/png"))],
    )
    assert upload.status_code == 200, upload.text
    profile = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/imports/{upload.json()['id']}/analyze",
        headers=headers,
    )
    assert profile.status_code == 200, profile.text
    activated = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/profile/{profile.json()['id']}/activate",
        headers=headers,
    )
    assert activated.status_code == 200, activated.text


def _product(client: TestClient, headers: dict[str, str], brand_id: str) -> str:
    product = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/products",
        headers=headers,
        json={"name": "Emerald Ring", "category": "ring", "metal_color": "gold"},
    ).json()
    uploaded = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product['id']}/images",
        headers=headers,
        files=[("file", ("ring.png", _png(), "image/png"))],
    )
    assert uploaded.status_code == 200, uploaded.text
    return product["id"]


def _ready_model(client: TestClient, headers: dict[str, str], brand_id: str) -> str:
    model = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/models",
        headers=headers,
        json={"type": "virtual", "name": "Aria", "config_json": {"hair": "dark"}},
    ).json()
    generated = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/models/{model['id']}/generate-previews",
        headers=headers,
    )
    assert generated.status_code == 200, generated.text
    return model["id"]


def _generate(
    client: TestClient,
    headers: dict[str, str],
    brand_id: str,
    product_id: str,
    mode: str = "studio",
    model_id: str | None = None,
    aspect_ratio: str = "4:5",
) -> dict:
    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations",
        headers=headers,
        json={
            "product_id": product_id,
            "mode": mode,
            "aspect_ratio": aspect_ratio,
            "brand_model_id": model_id,
        },
    )
    assert response.status_code == 200, response.text
    return response.json()


def test_studio_generation_completes(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    _activate_profile(client, normal_user_token_headers, brand_id)
    product_id = _product(client, normal_user_token_headers, brand_id)

    generation = _generate(client, normal_user_token_headers, brand_id, product_id)
    assert generation["status"] == "completed"
    assert generation["mode"] == "studio"
    assert generation["provider"] in {"fake", "openai"}
    assert len(generation["assets"]) == 1
    asset = generation["assets"][0]
    assert asset["integrity_status"] in {"passed", "needs_review", "failed"}
    assert asset["width"] == 1024 and asset["height"] == 1280

    download = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations/assets/{asset['id']}/download",
        headers=normal_user_token_headers,
    )
    assert download.status_code == 200
    assert download.headers["content-type"] == "image/png"


def test_on_model_requires_ready_model(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    _activate_profile(client, normal_user_token_headers, brand_id)
    product_id = _product(client, normal_user_token_headers, brand_id)

    missing = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations",
        headers=normal_user_token_headers,
        json={"product_id": product_id, "mode": "on_model"},
    )
    assert missing.status_code == 400

    model_id = _ready_model(client, normal_user_token_headers, brand_id)
    ready = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations",
        headers=normal_user_token_headers,
        json={"product_id": product_id, "mode": "on_model", "brand_model_id": model_id},
    )
    assert ready.status_code == 400
    assert "preserve product pixels" in ready.text


def test_campaign_generation_completes(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    _activate_profile(client, normal_user_token_headers, brand_id)
    product_id = _product(client, normal_user_token_headers, brand_id)
    generation = _generate(
        client,
        normal_user_token_headers,
        brand_id,
        product_id,
        mode="campaign",
        aspect_ratio="1:1",
    )
    assert generation["status"] == "completed"
    assert generation["assets"][0]["width"] == 1024


def test_generation_accepts_product_without_profile(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    product_id = _product(client, normal_user_token_headers, brand_id)
    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations",
        headers=normal_user_token_headers,
        json={"product_id": product_id, "mode": "studio"},
    )
    assert response.status_code == 200
    assert response.json()["brand_profile_id"] is None


def test_generation_requires_source_image(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    _activate_profile(client, normal_user_token_headers, brand_id)
    product = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/products",
        headers=normal_user_token_headers,
        json={"name": "No photo", "category": "pendant"},
    ).json()
    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations",
        headers=normal_user_token_headers,
        json={"product_id": product["id"], "mode": "studio"},
    )
    assert response.status_code == 400


def test_generation_is_tenant_isolated(
    client: TestClient, db: Session, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    _activate_profile(client, normal_user_token_headers, brand_id)
    product_id = _product(client, normal_user_token_headers, brand_id)
    generation = _generate(client, normal_user_token_headers, brand_id, product_id)
    other_headers = authentication_token_from_email(
        client=client, email=random_email(), db=db
    )
    assert (
        client.get(
            f"{settings.API_V1_STR}/brands/{brand_id}/generations/{generation['id']}",
            headers=other_headers,
        ).status_code
        == 404
    )


def test_failed_generation_can_retry(
    client: TestClient,
    normal_user_token_headers: dict[str, str],
    monkeypatch,
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    _activate_profile(client, normal_user_token_headers, brand_id)
    product_id = _product(client, normal_user_token_headers, brand_id)

    def fail(*_args, **_kwargs):
        raise RuntimeError("provider down")

    monkeypatch.setattr("app.modules.generations.service.generate_image", fail)
    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations",
        headers=normal_user_token_headers,
        json={"product_id": product_id, "mode": "studio"},
    )
    assert response.status_code == 200
    assert response.json()["status"] == "failed"
    assert response.json()["error_message"]

    monkeypatch.undo()
    retried = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations/{response.json()['id']}/retry",
        headers=normal_user_token_headers,
    )
    assert retried.status_code == 200, retried.text
    assert retried.json()["status"] == "completed"


def _seed_requests(
    brand_id: str, product_id: str, profile_id: str, statuses: list[str]
) -> list[str]:
    ids: list[str] = []
    with Session(engine) as session:
        for status in statuses:
            row = GenerationRequest(
                brand_id=uuid.UUID(brand_id),
                product_id=uuid.UUID(product_id),
                brand_profile_id=uuid.UUID(profile_id),
                mode="studio",
                status=status,
            )
            session.add(row)
            ids.append(str(row.id))
        session.commit()
    return ids


CREDIT_ERROR = "credits"


def test_credit_limit_blocks_generation_when_all_credits_used(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    _activate_profile(client, normal_user_token_headers, brand_id)
    product_id = _product(client, normal_user_token_headers, brand_id)
    generation = _generate(client, normal_user_token_headers, brand_id, product_id)
    profile_id = generation["brand_profile_id"]

    _seed_requests(brand_id, product_id, profile_id, ["completed"] * 99)

    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations",
        headers=normal_user_token_headers,
        json={"product_id": product_id, "mode": "studio"},
    )
    assert response.status_code == 400, response.text
    assert CREDIT_ERROR in response.json()["detail"]


def test_in_flight_generation_counts_against_credit_limit(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    _activate_profile(client, normal_user_token_headers, brand_id)
    product_id = _product(client, normal_user_token_headers, brand_id)
    generation = _generate(client, normal_user_token_headers, brand_id, product_id)
    profile_id = generation["brand_profile_id"]

    # 99 completed + 1 queued: the queued job will consume the last credit.
    _seed_requests(
        brand_id,
        product_id,
        profile_id,
        ["completed"] * 98 + ["queued"],
    )

    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations",
        headers=normal_user_token_headers,
        json={"product_id": product_id, "mode": "studio"},
    )
    assert response.status_code == 400, response.text
    assert CREDIT_ERROR in response.json()["detail"]


def test_last_credit_create_race_serializes(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    _activate_profile(client, normal_user_token_headers, brand_id)
    product_id = _product(client, normal_user_token_headers, brand_id)
    generation = _generate(client, normal_user_token_headers, brand_id, product_id)
    profile_id = generation["brand_profile_id"]

    # 99 used, exactly one credit left: only one of two concurrent creates may pass.
    _seed_requests(brand_id, product_id, profile_id, ["completed"] * 98)

    barrier = threading.Barrier(2)
    results: list[int] = []

    def create() -> None:
        with TestClient(app) as thread_client:
            barrier.wait()
            response = thread_client.post(
                f"{settings.API_V1_STR}/brands/{brand_id}/generations",
                headers=normal_user_token_headers,
                json={"product_id": product_id, "mode": "studio"},
            )
            results.append(response.status_code)

    threads = [threading.Thread(target=create) for _ in range(2)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join(timeout=120)

    assert sorted(results) == [200, 400]


def test_retry_blocked_when_credits_exhausted(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    _activate_profile(client, normal_user_token_headers, brand_id)
    product_id = _product(client, normal_user_token_headers, brand_id)
    generation = _generate(client, normal_user_token_headers, brand_id, product_id)
    profile_id = generation["brand_profile_id"]

    _seed_requests(brand_id, product_id, profile_id, ["completed"] * 99)
    failed_id = _seed_requests(brand_id, product_id, profile_id, ["failed"])[0]

    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations/{failed_id}/retry",
        headers=normal_user_token_headers,
    )
    assert response.status_code == 400, response.text
    assert CREDIT_ERROR in response.json()["detail"]


def test_queue_outage_marks_request_retryable(
    client: TestClient,
    normal_user_token_headers: dict[str, str],
    monkeypatch,
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    _activate_profile(client, normal_user_token_headers, brand_id)
    product_id = _product(client, normal_user_token_headers, brand_id)

    def boom(*_args, **_kwargs):
        raise RuntimeError("redis unavailable")

    monkeypatch.setattr("app.modules.generations.api.enqueue_generation", boom)
    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations",
        headers=normal_user_token_headers,
        json={"product_id": product_id, "mode": "studio"},
    )
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["status"] == "failed"
    assert "retry" in (data["error_message"] or "").lower()


def test_misconfigured_paid_provider_fails_loudly(
    client: TestClient,
    normal_user_token_headers: dict[str, str],
    monkeypatch,
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    _activate_profile(client, normal_user_token_headers, brand_id)
    product_id = _product(client, normal_user_token_headers, brand_id)

    # Setup ran on the default fake provider; the misconfiguration is applied
    # only for the generation call.
    monkeypatch.setattr(settings, "AI_PROVIDER", "openai")
    monkeypatch.setattr(settings, "AI_API_KEY", None)

    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations",
        headers=normal_user_token_headers,
        json={"product_id": product_id, "mode": "studio"},
    )
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["status"] == "failed"
    assert "credentials" in (data["error_message"] or "").lower()


def test_edit_mode_updates_a_product_image(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    _activate_profile(client, normal_user_token_headers, brand_id)
    product_id = _product(client, normal_user_token_headers, brand_id)
    image_id = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}",
        headers=normal_user_token_headers,
    ).json()["images"][0]["id"]

    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations",
        headers=normal_user_token_headers,
        json={
            "product_id": product_id,
            "mode": "edit",
            "aspect_ratio": "1:1",
            "source_asset_id": image_id,
            "edit_instruction": (
                "Remove the background completely and return the jewelry on a transparent background."
            ),
        },
    )
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["status"] == "completed"
    assert data["mode"] == "edit"
    assert "transparent background" in data["parameters_json"]["prompt"]
    # The source product image survives the edit.
    product = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}",
        headers=normal_user_token_headers,
    ).json()
    assert product["images"][0]["id"] == image_id


def test_edit_requires_brand_owned_source(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    _activate_profile(client, normal_user_token_headers, brand_id)
    product_id = _product(client, normal_user_token_headers, brand_id)
    other_brand = _brand(client, normal_user_token_headers, name="Other Brand")
    other_product = _product(client, normal_user_token_headers, other_brand)
    foreign_image_id = client.get(
        f"{settings.API_V1_STR}/brands/{other_brand}/products/{other_product}",
        headers=normal_user_token_headers,
    ).json()["images"][0]["id"]

    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations",
        headers=normal_user_token_headers,
        json={
            "product_id": product_id,
            "mode": "edit",
            "source_asset_id": foreign_image_id,
            "edit_instruction": "Make the background lighter.",
        },
    )
    assert response.status_code == 404, response.text


def test_edit_requires_instruction(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    _activate_profile(client, normal_user_token_headers, brand_id)
    product_id = _product(client, normal_user_token_headers, brand_id)
    image_id = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/products/{product_id}",
        headers=normal_user_token_headers,
    ).json()["images"][0]["id"]

    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations",
        headers=normal_user_token_headers,
        json={
            "product_id": product_id,
            "mode": "edit",
            "source_asset_id": image_id,
        },
    )
    assert response.status_code == 400, response.text


def test_refine_generated_output_preserves_original(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    _activate_profile(client, normal_user_token_headers, brand_id)
    product_id = _product(client, normal_user_token_headers, brand_id)
    original = _generate(client, normal_user_token_headers, brand_id, product_id)
    original_asset = original["assets"][0]["id"]

    response = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations",
        headers=normal_user_token_headers,
        json={
            "product_id": product_id,
            "mode": "edit",
            "aspect_ratio": "4:5",
            "source_asset_id": original_asset,
            "edit_instruction": "Warm the lighting and darken the backdrop.",
        },
    )
    assert response.status_code == 200, response.text
    refined = response.json()
    assert refined["status"] == "completed"
    assert refined["id"] != original["id"]
    assert refined["assets"][0]["id"] != original_asset

    # The original generation and its asset are untouched.
    still_there = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations/{original['id']}",
        headers=normal_user_token_headers,
    ).json()
    assert still_there["status"] == "completed"
    assert still_there["assets"][0]["id"] == original_asset


def test_delete_unreferenced_asset(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    _activate_profile(client, normal_user_token_headers, brand_id)
    product_id = _product(client, normal_user_token_headers, brand_id)
    generation = _generate(client, normal_user_token_headers, brand_id, product_id)
    asset_id = generation["assets"][0]["id"]

    response = client.delete(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations/assets/{asset_id}",
        headers=normal_user_token_headers,
    )
    assert response.status_code == 204, response.text

    download = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations/assets/{asset_id}/download",
        headers=normal_user_token_headers,
    )
    assert download.status_code == 404

    # Usage history is retained: the completed request still counts.
    credits = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/credits",
        headers=normal_user_token_headers,
    ).json()
    assert credits["used_units"] >= 1


def test_delete_blocked_when_referenced_by_draft(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    _activate_profile(client, normal_user_token_headers, brand_id)
    product_id = _product(client, normal_user_token_headers, brand_id)
    generation = _generate(client, normal_user_token_headers, brand_id, product_id)
    asset_id = generation["assets"][0]["id"]
    draft = client.post(
        f"{settings.API_V1_STR}/brands/{brand_id}/drafts",
        headers=normal_user_token_headers,
        json={"generated_asset_id": asset_id},
    )
    assert draft.status_code == 200, draft.text

    response = client.delete(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations/assets/{asset_id}",
        headers=normal_user_token_headers,
    )
    assert response.status_code == 400, response.text

    download = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations/assets/{asset_id}/download",
        headers=normal_user_token_headers,
    )
    assert download.status_code == 200


def test_delete_rejects_other_brand_asset(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    _activate_profile(client, normal_user_token_headers, brand_id)
    product_id = _product(client, normal_user_token_headers, brand_id)
    generation = _generate(client, normal_user_token_headers, brand_id, product_id)
    asset_id = generation["assets"][0]["id"]

    other_brand = _brand(client, normal_user_token_headers, name="Delete Other")
    response = client.delete(
        f"{settings.API_V1_STR}/brands/{other_brand}/generations/assets/{asset_id}",
        headers=normal_user_token_headers,
    )
    assert response.status_code == 404, response.text


def test_generation_list_includes_assets(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    brand_id = _brand(client, normal_user_token_headers)
    _activate_profile(client, normal_user_token_headers, brand_id)
    product_id = _product(client, normal_user_token_headers, brand_id)
    generation = _generate(client, normal_user_token_headers, brand_id, product_id)

    listed = client.get(
        f"{settings.API_V1_STR}/brands/{brand_id}/generations",
        headers=normal_user_token_headers,
    ).json()
    row = next(item for item in listed["data"] if item["id"] == generation["id"])
    assert row["assets"]
    assert row["assets"][0]["id"] == generation["assets"][0]["id"]
