"""Project current, durable events into a per-membership inbox.

Only preferences and read receipts require writes. The underlying event disappearing (e.g. a changed
schedule) also removes its notification, without cleanup jobs.
"""

import uuid
from datetime import UTC, datetime, time, timedelta

from fastapi import APIRouter
from sqlmodel import SQLModel, col, select

from app.api.deps import SessionDep
from app.modules.brands.deps import BrandMembership
from app.modules.brands.models import Membership
from app.modules.content.models import ContentDraft
from app.modules.generations.models import GenerationRequest

from .calendar import TEHRAN
from .models import PlannerEntry

inbox_router = APIRouter()


class Preferences(SQLModel):
    reminders: bool = True
    generations: bool = True
    approvals: bool = True


class Notice(SQLModel):
    key: str
    kind: str
    at: datetime
    read: bool
    title: str
    planner_id: uuid.UUID | None = None
    draft_id: uuid.UUID | None = None
    generation_id: uuid.UUID | None = None


class Inbox(SQLModel):
    preferences: Preferences
    items: list[Notice]


class InboxChange(SQLModel):
    preferences: Preferences | None = None
    read: list[str] | None = None


def reminder(entry: PlannerEntry, now: datetime) -> tuple[str, datetime] | None:
    due = datetime.combine(entry.day, entry.planned_time or time.min, TEHRAN)
    if not entry.planned_time:
        due += timedelta(days=1)
    if now >= due:
        return "overdue", due
    if entry.planned_time and due - now <= timedelta(minutes=15):
        return "soon", due - timedelta(minutes=15)
    return None


@inbox_router.get("/inbox")
def read_inbox(session: SessionDep, membership: BrandMembership) -> Inbox:
    state = membership.inbox or {}
    prefs = Preferences.model_validate(state.get("preferences", {}))
    seen = set(state.get("read", []))
    items: list[Notice] = []
    now = datetime.now(TEHRAN)
    brand = membership.brand_id
    user = membership.user_id
    # Bound the catch-up window. Older unfinished work remains in the backlog.
    cutoff = now - timedelta(days=7)
    if prefs.reminders:
        plans = session.exec(
            select(PlannerEntry).where(
                PlannerEntry.brand_id == brand,
                col(PlannerEntry.published_at).is_(None),
                PlannerEntry.day >= now.date() - timedelta(days=1),
                PlannerEntry.day <= (now + timedelta(minutes=15)).date(),
            )
        )
        for entry in plans:
            event = reminder(entry, now)
            if event:
                kind, at = event
                key = f"{kind}:{entry.id}:{at.isoformat()}"
                items.append(
                    Notice(
                        key=key,
                        kind=kind,
                        at=at,
                        read=key in seen,
                        title=entry.title,
                        planner_id=entry.id,
                    )
                )
    jobs = []
    if prefs.generations:
        jobs = list(
            session.exec(
                select(GenerationRequest)
                .where(
                    GenerationRequest.brand_id == brand,
                    GenerationRequest.updated_at >= cutoff,
                    col(GenerationRequest.status).in_(["completed", "failed"]),
                    GenerationRequest.parameters_json["_owner"].as_string()
                    == str(user),
                )
                .order_by(
                    col(GenerationRequest.updated_at).desc(), col(GenerationRequest.id)
                )
                .limit(20)
            )
        )
    drafts = []
    if prefs.approvals:
        mine = (col(ContentDraft.created_by) == user) & col(ContentDraft.status).in_(
            ["approved", "rejected"]
        )
        if membership.role == "owner":
            mine = mine | (col(ContentDraft.status) == "needs_approval")
        drafts = list(
            session.exec(
                select(ContentDraft)
                .where(
                    ContentDraft.brand_id == brand,
                    ContentDraft.updated_at >= cutoff,
                    mine,
                )
                .order_by(col(ContentDraft.updated_at).desc(), col(ContentDraft.id))
                .limit(20)
            )
        )
    links = session.exec(
        select(PlannerEntry)
        .where(
            PlannerEntry.brand_id == brand,
            col(PlannerEntry.generation_id).in_([g.id for g in jobs])
            | col(PlannerEntry.draft_id).in_([d.id for d in drafts]),
        )
        .order_by(col(PlannerEntry.day), col(PlannerEntry.id))
    )
    plans_by_job: dict[uuid.UUID, PlannerEntry] = {}
    plans_by_draft: dict[uuid.UUID, PlannerEntry] = {}
    plan: PlannerEntry | None
    for plan in links:
        if plan.generation_id:
            plans_by_job[plan.generation_id] = plan
        if plan.draft_id and not plan.published_at:
            plans_by_draft.setdefault(plan.draft_id, plan)
    for job in jobs:
        kind = (
            "failed"
            if job.status == "failed"
            else "grid"
            if job.parameters_json.get("kind") == "grid"
            else "completed"
        )
        key = f"{kind}:{job.id}"
        plan = plans_by_job.get(job.id)
        items.append(
            Notice(
                key=key,
                kind=kind,
                at=job.updated_at.astimezone(UTC),
                read=key in seen,
                title=plan.title if plan else "",
                planner_id=plan.id if plan else None,
                generation_id=job.id,
            )
        )
    for draft in drafts:
        if (draft.approved_by or draft.review_actor or draft.created_by) == user:
            continue
        key = f"{draft.status}:{draft.id}:{draft.updated_at.isoformat()}"
        plan = plans_by_draft.get(draft.id)
        items.append(
            Notice(
                key=key,
                kind=draft.status,
                at=draft.updated_at.astimezone(UTC),
                read=key in seen,
                title=plan.title if plan else "",
                planner_id=plan.id if plan else None,
                draft_id=draft.id,
            )
        )
    items.sort(key=lambda n: (n.at, n.key), reverse=True)
    return Inbox(preferences=prefs, items=items[:30])


@inbox_router.patch("/inbox")
def update_inbox(
    session: SessionDep, membership: BrandMembership, body: InboxChange
) -> Inbox:
    member = session.exec(
        select(Membership)
        .where(Membership.id == membership.id)
        .with_for_update()
        .execution_options(populate_existing=True)
    ).one()
    state = dict(member.inbox or {})
    if body.read:
        visible = {n.key for n in read_inbox(session, member).items}
        receipts = dict.fromkeys(state.get("read", []))
        receipts.update(dict.fromkeys(visible.intersection(body.read)))
        state["read"] = list(receipts)[-300:]
    if body.preferences:
        state["preferences"] = body.preferences.model_dump()
    member.inbox = state
    session.commit()
    return read_inbox(session, member)
