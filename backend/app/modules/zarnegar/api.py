import uuid
from datetime import UTC, date
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, Response
from sqlalchemy import func
from sqlmodel import select

from app.api.deps import SessionDep
from app.modules.brands.deps import BrandMembership
from app.modules.content.api import get_draft_or_404
from app.modules.content.models import ContentDraft
from app.modules.generations.models import GenerationRequest, GenerationStatus
from app.modules.zarnegar.models import (
    CreditActivity,
    CreditSummary,
    PlannerEntry,
    PlannerFields,
    PlannerPublic,
    PlannerUpdate,
)

router = APIRouter(prefix="/brands/{brand_id}", tags=["Zarnegar"])
STARTING_UNITS = 100


def _public(entry: PlannerEntry, draft_status: str | None) -> PlannerPublic:
    return PlannerPublic(
        **entry.model_dump(exclude={"brand_id"}), draft_status=draft_status
    )


def _locked_entry(
    session: SessionDep, brand_id: uuid.UUID, entry_id: uuid.UUID, version: int
) -> PlannerEntry:
    entry = session.exec(
        select(PlannerEntry)
        .where(PlannerEntry.id == entry_id, PlannerEntry.brand_id == brand_id)
        .with_for_update()
    ).first()
    if entry is None:
        raise HTTPException(404, "Planner entry not found")
    if entry.version != version:
        raise HTTPException(409, "Planner entry changed; reload and try again")
    return entry


@router.get("/planner")
def list_planner_entries(
    session: SessionDep, membership: BrandMembership, start: date, end: date
) -> list[PlannerPublic]:
    if not 0 <= (end - start).days <= 31:
        raise HTTPException(422, "Choose a date range of up to 32 days")
    rows = session.exec(
        select(PlannerEntry, ContentDraft.status)
        .outerjoin(
            ContentDraft,
            (PlannerEntry.draft_id == ContentDraft.id)
            & (PlannerEntry.brand_id == ContentDraft.brand_id),
        )
        .where(
            PlannerEntry.brand_id == membership.brand_id,
            PlannerEntry.day >= start,
            PlannerEntry.day <= end,
        )
        .order_by(PlannerEntry.day, PlannerEntry.planned_time, PlannerEntry.id)
    )
    return [_public(entry, status) for entry, status in rows]


@router.post("/planner", status_code=201)
def create_planner_entry(
    session: SessionDep, membership: BrandMembership, body: PlannerFields
) -> PlannerPublic:
    status = (
        get_draft_or_404(session, membership.brand_id, body.draft_id).status
        if body.draft_id
        else None
    )
    entry = PlannerEntry(**body.model_dump(), brand_id=membership.brand_id)
    session.add(entry)
    session.commit()
    session.refresh(entry)
    return _public(entry, status)


@router.patch("/planner/{entry_id}")
def update_planner_entry(
    session: SessionDep,
    membership: BrandMembership,
    entry_id: uuid.UUID,
    body: PlannerUpdate,
) -> PlannerPublic:
    entry = _locked_entry(session, membership.brand_id, entry_id, body.version)
    status = (
        get_draft_or_404(session, membership.brand_id, body.draft_id).status
        if body.draft_id
        else None
    )
    entry.sqlmodel_update(body.model_dump(exclude={"version"}))
    entry.version += 1
    session.commit()
    session.refresh(entry)
    return _public(entry, status)


@router.delete("/planner/{entry_id}", status_code=204)
def delete_planner_entry(
    session: SessionDep,
    membership: BrandMembership,
    entry_id: uuid.UUID,
    version: Annotated[int, Query(ge=1)],
) -> Response:
    session.delete(_locked_entry(session, membership.brand_id, entry_id, version))
    session.commit()
    return Response(status_code=204)


@router.get("/credits")
def read_credits(
    session: SessionDep,
    membership: BrandMembership,
    response: Response,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> CreditSummary:
    response.headers["Cache-Control"] = "private, no-store"
    filters = (
        GenerationRequest.brand_id == membership.brand_id,
        GenerationRequest.status == GenerationStatus.COMPLETED.value,
    )
    used = session.exec(
        select(func.count()).select_from(GenerationRequest).where(*filters)
    ).one()
    rows = session.exec(
        select(GenerationRequest.id, GenerationRequest.updated_at)
        .where(*filters)
        .order_by(GenerationRequest.updated_at.desc(), GenerationRequest.id.desc())
        .offset(offset)
        .limit(20)
    )
    return CreditSummary(
        starting_units=STARTING_UNITS,
        used_units=used,
        available_units=max(0, STARTING_UNITS - used),
        activity=[
            CreditActivity(
                generation_id=generation_id,
                recorded_at=recorded_at.replace(tzinfo=UTC).isoformat(),
                units=-1,
            )
            for generation_id, recorded_at in rows
        ],
    )
