import json
import uuid
from datetime import UTC, date, datetime, timedelta
from typing import Annotated
from zoneinfo import ZoneInfo

from fastapi import APIRouter, HTTPException, Query, Response
from sqlmodel import col, select

from app.api.deps import SessionDep
from app.core.config import settings
from app.modules.brand_import.models import BrandProfile, ProfileStatus
from app.modules.brands.deps import BrandMembership
from app.modules.content.api import get_draft_or_404
from app.modules.content.models import ContentDraft
from app.modules.generations.models import GenerationRequest, GenerationStatus
from app.modules.generations.service import STARTING_UNITS, credit_usage, settled_units
from app.modules.products.models import Product
from app.modules.zarnegar.models import (
    CreditActivity,
    CreditSummary,
    PlannerEntry,
    PlannerFields,
    PlannerPublic,
    PlannerSuggestion,
    PlannerUpdate,
)
from app.providers.ai import generate_text

router = APIRouter(prefix="/brands/{brand_id}", tags=["Zarnegar"])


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


@router.post("/planner/suggestions", status_code=200)
def suggest_planner_entries(
    session: SessionDep, membership: BrandMembership
) -> list[PlannerSuggestion]:
    """Propose a short list of planner entries for the coming week.

    Fake provider: deterministic suggestions from the brand's products.
    Real provider: JSON from the text model, validated before use.
    """
    products = session.exec(
        select(Product)
        .where(Product.brand_id == membership.brand_id)
        .order_by(Product.created_at)
    ).all()
    today = datetime.now(ZoneInfo("Asia/Tehran")).date()
    if settings.AI_PROVIDER == "openai":
        profile = session.exec(
            select(BrandProfile).where(
                BrandProfile.brand_id == membership.brand_id,
                BrandProfile.status == ProfileStatus.ACTIVE.value,
            )
        ).first()
        identity = (profile.profile_json if profile else {}).get("identity", {})
        catalog = ", ".join(product.name for product in products) or "jewelry"
        prompt = (
            "Propose up to 3 social media calendar entries for the next 7 days "
            f"for {identity.get('brand_name', 'a jewelry brand')} ({catalog}). "
            'Return JSON only: [{"title": string, "day": "YYYY-MM-DD", '
            '"kind": "post"|"story"}] with day between '
            f"{today.isoformat()} and {(today + timedelta(days=7)).isoformat()}."
        )
        try:
            payload = json.loads(generate_text("You plan social calendars.", prompt))
            suggestions = [PlannerSuggestion.model_validate(item) for item in payload]
        except Exception as exc:  # noqa: BLE001
            raise HTTPException(
                502, "AI suggestions returned an invalid response. Nothing was saved."
            ) from exc
        return suggestions[:3]
    kinds = ["post", "story", "post"]
    return [
        PlannerSuggestion(
            title=f"{product.name} showcase",
            day=today + timedelta(days=2 * index),
            kind=kinds[index % len(kinds)],
        )
        for index, product in enumerate(products[:3])
    ]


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
    used, in_flight = credit_usage(session, membership.brand_id)
    rows = session.exec(
        select(
            GenerationRequest.id,
            GenerationRequest.updated_at,
            GenerationRequest.parameters_json,
            GenerationRequest.status,
        )
        .where(
            GenerationRequest.brand_id == membership.brand_id,
            (GenerationRequest.status == GenerationStatus.COMPLETED.value)
            | (
                (GenerationRequest.status == "failed")
                & (
                    col(GenerationRequest.parameters_json)["_job"]["index"].as_integer()
                    > 0
                )
            ),
        )
        .order_by(GenerationRequest.updated_at.desc(), GenerationRequest.id.desc())
        .offset(offset)
        .limit(20)
    )
    return CreditSummary(
        starting_units=STARTING_UNITS,
        used_units=used,
        available_units=max(0, STARTING_UNITS - used - in_flight),
        activity=[
            CreditActivity(
                generation_id=generation_id,
                recorded_at=recorded_at.replace(tzinfo=UTC).isoformat(),
                units=-settled_units(status, params),
            )
            for generation_id, recorded_at, params, status in rows
        ],
    )
