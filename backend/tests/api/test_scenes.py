import uuid

from sqlmodel import Session

from app.core.config import settings
from app.core.db import engine
from app.modules.generations.service import run_generation
from app.modules.generations.styles import SCENES, material_reference, scene_prompt
from app.providers import kie
from tests.api.test_generations import _brand, _png, _product


def test_scene_prompts():
    for key, scene in SCENES.items():
        prompt = scene_prompt(
            key, "source", False, {"primary": "#123456"}, "modern", "4:5", "ring", ""
        )
        assert scene.surface in prompt and scene.light in prompt
        assert ("#123456" in prompt) == (key != "white")
        assert "stone count" in prompt
        if key == "model":
            assert "finger" in prompt
    plate = scene_prompt("black", "draw a ring", True, {}, "minimal", "1:1", "ring", "")
    assert "draw a ring" not in plate and "empty" in plate and "slate" in plate


def test_preferences_and_request(
    client, normal_user_token_headers, superuser_token_headers
):
    h = normal_user_token_headers
    brand = _brand(client, h)
    path = f"/api/v1/brands/{brand}/generations"
    url = path + "/styles"
    assert client.get(url, headers=superuser_token_headers).status_code == 404
    for action in ("favorite", "favorite", "default"):
        result = client.put(url, headers=h, json={"scene": "black", "action": action})
        assert result.status_code == 200
    assert client.get(url, headers=h).json() == {
        "default_scene": "black",
        "favorites": ["black"],
        "owner": True,
    }
    assert (
        client.put(
            url, headers=h, json={"scene": "black", "action": "unfavorite"}
        ).json()["favorites"]
        == []
    )
    product = _product(client, h, brand)
    body = {"scene": "model", "product_id": product}
    assert client.post(path, headers=h, json=body).status_code == 422
    body["scene"] = "black"
    data = client.post(path, headers=h, json=body).json()
    assert data["prompt_version"] == "scene-1"
    assert "black slate" in data["parameters_json"]["prompt"]


def test_kie_style_reference(client, normal_user_token_headers, monkeypatch):
    h = normal_user_token_headers
    b = _brand(client, h)
    p = _product(client, h, b)

    async def queued(_):
        pass

    monkeypatch.setattr("app.modules.generations.api.enqueue_generation", queued)
    monkeypatch.setattr(settings, "IMAGE_PROVIDER", "kie")
    monkeypatch.setattr(settings, "TASKS_EAGER", False)
    monkeypatch.setattr(settings, "KIE_API_KEY", "test-only")
    monkeypatch.setattr(kie, "balance", lambda: {"available": True, "balance": 100})
    calls = []
    monkeypatch.setattr(
        kie,
        "submit",
        lambda *args, before_submit: (
            (calls.append(args) or "abc") if before_submit() else None
        ),
    )
    results = iter([None, _png()])
    monkeypatch.setattr(kie, "poll", lambda task: next(results))
    path = f"/api/v1/brands/{b}/generations"
    data = client.post(
        path,
        headers=h,
        json={
            "product_id": p,
            "quoted_units": 6,
            "scene": "silk",
            "aspect_ratio": "1:1",
            "client_request_id": str(uuid.uuid4()),
        },
    ).json()
    for status in ("processing", "processing", "completed", "completed"):
        with Session(engine) as session:
            req = run_generation(session, uuid.UUID(data["id"]))
            assert req.status == status
            if status == "processing":
                assert req.parameters_json["_job"]["task"] == "abc"
    assert len(calls) == 1
    assert calls[0][2] == [_png(), material_reference("silk")]
    assert "surface texture" in calls[0][1]


def test_team_preferences(client, db, normal_user_token_headers):
    from tests.api.test_brands import _create_user_and_headers

    owner = normal_user_token_headers
    brand = _brand(client, owner)
    email, manager = _create_user_and_headers(client, db)
    path = f"/api/v1/brands/{brand}"
    assert (
        client.post(
            path + "/members",
            headers=owner,
            json={"email": email, "role": "content_manager"},
        ).status_code
        == 200
    )
    url = path + "/generations/styles"
    assert (
        client.put(
            url, headers=owner, json={"action": "default", "scene": "silk"}
        ).status_code
        == 200
    )
    assert (
        client.put(
            url, headers=manager, json={"action": "clear", "scene": "silk"}
        ).status_code
        == 403
    )
    assert client.put(
        url, headers=manager, json={"action": "favorite", "scene": "stone"}
    ).json() == {"favorites": ["stone"], "owner": False, "default_scene": "silk"}
    assert client.get(url, headers=owner).json()["favorites"] == []
