import uuid
from datetime import datetime, time, timedelta

from sqlmodel import Session

from app.core.db import engine
from app.modules.generations import service
from app.modules.generations.models import GeneratedAsset
from app.modules.zarnegar.calendar import TEHRAN
from app.modules.zarnegar.inbox import reminder
from app.modules.zarnegar.models import PlannerEntry
from tests.api.test_generations import _product
from tests.api.test_smart import fixture
from tests.api.test_standalone_generations import _brand, _standalone_image


def test_reminder_boundaries():
    due = datetime(2026, 5, 1, 12, 30, tzinfo=TEHRAN)
    entry = PlannerEntry(
        day=due.date(), planned_time=due.time(), brand_id=uuid.uuid4(), title="A"
    )
    assert reminder(entry, due - timedelta(minutes=16)) is None
    assert reminder(entry, due - timedelta(minutes=15))[0] == "soon"
    assert reminder(entry, due)[0] == "overdue"
    entry.planned_time = None
    assert reminder(entry, due) is None
    midnight = datetime.combine(entry.day + timedelta(days=1), time.min, TEHRAN)
    assert reminder(entry, midnight) == ("overdue", midnight)


def test_schedule_and_inbox(client, normal_user_token_headers):
    h = normal_user_token_headers
    brand = _brand(client, h)
    root = f"/api/v1/brands/{brand}"
    inbox = root + "/inbox"
    path = root + "/planner"
    today = datetime.now(TEHRAN).date()
    body = {"title": "Ring", "day": str(today - timedelta(days=1))}
    e = client.post(path, json=body, headers=h).json()
    assert e["overdue"] and not e["ready"]
    assert client.get(path + "/backlog", headers=h).json()["count"] == 1
    (notice,) = client.get(inbox, headers=h).json()["items"]
    assert notice["planner_id"] == e["id"] and not notice["read"]
    for _ in range(2):
        assert client.patch(inbox, headers=h, json={"read": [notice["key"]]}).json()[
            "items"
        ][0]["read"]
    assert client.get(inbox, headers=h).json()["items"][0]["read"]
    other = _brand(client, h)
    assert not client.get(f"/api/v1/brands/{other}/inbox", headers=h).json()["items"]
    assert (
        client.post(
            path,
            headers=h,
            json={**body, "source_image_id": _standalone_image(client, h, other)},
        ).status_code
        == 404
    )
    product = _product(client, h, brand)
    moved = {
        **body,
        "day": str(today + timedelta(days=1)),
        "planned_time": "09:00",
        "product_id": product,
        "version": 1,
    }
    url = path + "/" + e["id"]
    assert client.patch(url, json=moved, headers=h).json()["product_id"] == product
    assert client.patch(url, json=moved, headers=h).status_code == 409
    assert not client.get(inbox, headers=h).json()["items"]
    client.patch(url, json={**body, "version": 2}, headers=h)
    assert (
        client.patch(
            inbox, headers=h, json={"preferences": {"reminders": False}}
        ).json()["items"]
        == []
    )
    assert not client.get(inbox, headers=h).json()["preferences"]["reminders"]
    client.patch(inbox, headers=h, json={"preferences": {"reminders": True}})
    assert client.delete(url + "?version=3", headers=h).status_code == 204
    assert not client.get(inbox, headers=h).json()["items"]
    assert client.get(root + "/products/" + product, headers=h).status_code == 200


def test_resume_to_manual_publication(client, normal_user_token_headers, monkeypatch):
    h = normal_user_token_headers
    brand = _brand(client, h)
    root = f"/api/v1/brands/{brand}"
    source = _standalone_image(client, h, brand)
    calls = []

    def generate(prompt, sources, aspect):
        assert sources
        calls.append(aspect)
        return fixture(2048 if "contact sheet" in prompt else 1024)

    monkeypatch.setattr(service, "generate_image", generate)
    body = {
        "day": str(datetime.now(TEHRAN).date()),
        "title": "Jewelry",
        "kind": "story",
    }
    path = root + "/planner"
    entry = client.post(
        path, json={**body, "source_image_id": source}, headers=h
    ).json()
    url = path + "/" + entry["id"]

    def read():
        return client.get(url, headers=h).json()

    assert read()["source_image_id"] == source and not calls

    def link():
        return {"planner_id": entry["id"], "planner_version": read()["version"]}

    payload = {
        **link(),
        "client_request_id": str(uuid.uuid4()),
        "quoted_units": 2,
        "source_image_id": source,
        "smart": {"action": "start", "style": "studio"},
    }
    for _ in range(2):
        batch = client.post(root + "/generations", headers=h, json=payload).json()
        assert batch["id"] == read()["generation_id"]
    assert (
        client.post(
            root + "/generations",
            headers=h,
            json={**payload, "client_request_id": str(uuid.uuid4())},
        ).status_code
        == 409
    )
    client.patch(
        url,
        headers=h,
        json={
            **body,
            "version": read()["version"],
            "selected_cell": 4,
            "resume_generation_id": batch["id"],
        },
    )
    assert read()["selected_cell"] == 4 and len(calls) == 1
    # Legacy missing bracelet result from before explicit presence checks.
    with Session(engine) as db:
        grid = db.get(GeneratedAsset, uuid.UUID(batch["assets"][0]["id"]))
        findings = grid.integrity_findings_json
        cells = list(findings["fidelity"]["cells"])
        cells[7] = {
            "status": "inconclusive",
            "view": 0,
            "expert": {
                "decision": "reject",
                "score": 0,
                "uncertain": False,
                "changed": ["shape"],
            },
        }
        grid.integrity_findings_json = {
            **findings,
            "fidelity": {**findings["fidelity"], "cells": cells},
        }
        db.add(grid)
        db.commit()
    detail = client.get(root + "/generations/" + batch["id"], headers=h).json()
    assert (
        detail["assets"][0]["integrity_findings_json"]["fidelity"]["cells"][7]["status"]
        == "unavailable"
    )
    assert (
        client.patch(
            url,
            headers=h,
            json={
                **body,
                "version": read()["version"],
                "selected_cell": 7,
                "resume_generation_id": batch["id"],
            },
        ).status_code
        == 422
    )
    assert read()["selected_cell"] == 4
    assert (
        client.post(
            root + "/generations",
            headers=h,
            json={
                "client_request_id": str(uuid.uuid4()),
                "smart": {"action": "final", "batch_id": batch["id"], "cell": 7},
                "quoted_units": 1,
            },
        ).status_code
        == 422
    )
    assert len(calls) == 1
    final = client.post(
        root + "/generations",
        headers=h,
        json={
            **link(),
            "client_request_id": str(uuid.uuid4()),
            "quoted_units": 1,
            "smart": {"action": "final", "cell": 4, "batch_id": batch["id"]},
        },
    ).json()
    assert read()["generation_id"] == final["id"]
    asset = final["assets"][0]["id"]
    items = client.get(root + "/inbox", headers=h).json()["items"]
    assert {n["generation_id"] for n in items} == {batch["id"], final["id"]}
    assert all(
        n["read"]
        for n in client.patch(
            root + "/inbox", headers=h, json={"read": [n["key"] for n in items]}
        ).json()["items"]
    )
    draft = client.post(
        root + "/drafts", headers=h, json={**link(), "generated_asset_id": asset}
    ).json()
    assert draft["id"] == read()["draft_id"]
    detail = root + "/drafts/" + draft["id"]

    def publish(value):
        return client.patch(
            url,
            headers=h,
            json={**body, "version": read()["version"], "published": value},
        )

    assert publish(True).status_code == 409
    client.patch(detail, headers=h, json={"caption": "Caption"})
    client.post(detail + "/submit", headers=h)
    client.post(detail + "/reject", headers=h)
    assert read()["draft_status"] == "rejected"
    client.post(detail + "/submit", headers=h)

    def integrity(status):
        with Session(engine) as db:
            db.get(GeneratedAsset, uuid.UUID(asset)).integrity_status = status
            db.commit()

    integrity("passed")
    assert client.post(detail + "/approve", headers=h).status_code == 200
    assert read()["ready"]
    repeat = client.post(path, headers=h, json={**body, "asset_id": asset}).json()
    assert repeat["ready"]
    assert repeat["draft_id"] != draft["id"]
    story = client.post(
        path, headers=h, json={**body, "kind": "story", "draft_id": draft["id"]}
    ).json()
    assert story["kind"] == "story"
    assert story["draft_id"] not in (repeat["draft_id"], draft["id"])
    integrity("failed")
    assert not read()["ready"] and publish(True).status_code == 409
    integrity("passed")
    assert publish(True).json()["published_at"]
    assert (
        client.get(path + "/" + repeat["id"], headers=h).json()["published_at"] is None
    )
    assert publish(False).json()["published_at"] is None
    client.patch(detail, headers=h, json={"caption": "Changed"})
    assert not read()["ready"]
    for other in [repeat, story]:
        assert client.get(path + "/" + other["id"], headers=h).json()["ready"]
        assert (
            client.get(root + "/drafts/" + other["draft_id"], headers=h).json()[
                "caption"
            ]
            == "Caption"
        )
    assert (
        client.delete(url + "?version=" + str(read()["version"]), headers=h).status_code
        == 204
    )
    assert client.get(detail, headers=h).status_code == 200
    assert len(calls) == 2


def test_reviewer_inbox(client, db, normal_user_token_headers):
    from tests.api.test_content import _draft, _setup
    from tests.utils.user import authentication_token_from_email
    from tests.utils.utils import random_email

    owner = normal_user_token_headers
    brand, _, asset = _setup(client, owner)
    email = random_email()
    editor = authentication_token_from_email(client=client, email=email, db=db)
    root = f"/api/v1/brands/{brand}"
    assert client.get(root + "/inbox", headers=editor).status_code == 404
    client.post(
        root + "/members",
        headers=owner,
        json={"email": email, "role": "content_manager"},
    )
    draft = _draft(client, editor, brand, asset)
    detail = root + "/drafts/" + draft["id"]
    client.patch(detail, headers=editor, json={"caption": "One"})

    def notices(headers):
        return [
            n["kind"]
            for n in client.get(root + "/inbox", headers=headers).json()["items"]
            if n.get("draft_id") == draft["id"]
        ]

    for action, result in [("reject", "rejected"), ("approve", "approved")]:
        assert client.post(detail + "/submit", headers=editor).status_code == 200
        assert notices(owner) == ["needs_approval"]
        assert not notices(editor)
        assert client.post(detail + "/approve", headers=editor).status_code == 403
        assert client.post(detail + "/" + action, headers=owner).status_code == 200
        assert notices(editor) == [result]
        assert not notices(owner)
