import json
import uuid
from datetime import UTC, date, datetime, timedelta
from typing import Annotated
from zoneinfo import ZoneInfo

from fastapi import APIRouter, HTTPException, Query, Response
from sqlalchemy import func
from sqlmodel import col, select

from app.api.deps import SessionDep
from app.core.config import settings
from app.modules.brand_import.models import BrandProfile, ProfileStatus
from app.modules.brands.deps import BrandMembership
from app.modules.content.models import ContentDraft
from app.modules.generations import smart
from app.modules.generations.models import (
    GeneratedAsset,
    GenerationRequest,
    GenerationStatus,
)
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

from .calendar import TEHRAN, cards, locked_entry, ready, validate_source
from .inbox import inbox_router
from .models import Backlog

router = APIRouter(prefix="/brands/{brand_id}", tags=["Zarnegar"])
router.include_router(inbox_router)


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
        .order_by(col(Product.created_at))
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
    return [
        PlannerSuggestion(
            title=f"{product.name} showcase",
            day=today + timedelta(days=2 * index),
            kind="story" if index == 1 else "post",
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
        select(PlannerEntry)
        .where(
            PlannerEntry.brand_id == membership.brand_id,
            PlannerEntry.day >= start,
            PlannerEntry.day <= end,
        )
        .order_by(
            col(PlannerEntry.day), col(PlannerEntry.planned_time), col(PlannerEntry.id)
        )
    ).all()
    return cards(session, list(rows))


@router.get("/planner/backlog")
def planner_backlog(
    session: SessionDep, membership: BrandMembership, offset: int = Query(0, ge=0)
) -> Backlog:
    where = (
        PlannerEntry.brand_id == membership.brand_id,
        PlannerEntry.day < datetime.now(TEHRAN).date(),
        col(PlannerEntry.published_at).is_(None),
    )
    rows = session.exec(
        select(PlannerEntry)
        .where(*where)
        .order_by(
            col(PlannerEntry.day).desc(),
            col(PlannerEntry.planned_time),
            col(PlannerEntry.id),
        )
        .offset(offset)
        .limit(10)
    ).all()
    return Backlog(
        count=session.exec(
            select(func.count()).select_from(PlannerEntry).where(*where)
        ).one(),
        entries=cards(session, list(rows)),
    )


@router.get("/planner/{entry_id}")
def read_plan(
    session: SessionDep, membership: BrandMembership, entry_id: uuid.UUID
) -> PlannerPublic:
    entry = session.get(PlannerEntry, entry_id)
    if not entry or entry.brand_id != membership.brand_id:
        raise HTTPException(404, "Planner entry not found")
    return cards(session, [entry])[0]


@router.post("/planner", status_code=201)
def create_planner_entry(
    session: SessionDep, membership: BrandMembership, body: PlannerFields
) -> PlannerPublic:
    entry = PlannerEntry(**body.model_dump(), brand_id=membership.brand_id)
    validate_source(session, entry, membership.user_id)
    session.add(entry)
    session.commit()
    return cards(session, [entry])[0]


@router.patch("/planner/{entry_id}")
def update_planner_entry(
    session: SessionDep,
    membership: BrandMembership,
    entry_id: uuid.UUID,
    body: PlannerUpdate,
) -> PlannerPublic:
    entry = locked_entry(session, membership.brand_id, entry_id, body.version)
    if body.published is not None:
        if body.published:
            draft = session.exec(
                select(ContentDraft)
                .where(
                    ContentDraft.brand_id == membership.brand_id,
                    ContentDraft.id == entry.draft_id,
                )
                .with_for_update()
            ).first()
            asset = (
                session.get(GeneratedAsset, draft.generated_asset_id) if draft else None
            )
            if (
                not draft
                or not draft.approved_at
                or not asset
                or not ready(draft.status, asset.integrity_status)
            ):
                raise HTTPException(409, "Approval required")
            entry.published_at = entry.published_at or datetime.now(UTC)
        else:
            entry.published_at = None
    elif entry.published_at:
        raise HTTPException(409, "Undo publication before editing")
    else:
        if body.resume_generation_id:
            if not entry.generation_id or entry.draft_id:
                raise HTTPException(409, "No active preview")
            owner = str(membership.user_id)
            current = smart.owned(session, entry.brand_id, owner, entry.generation_id)
            target = smart.owned(
                session, entry.brand_id, owner, body.resume_generation_id
            )
            session_id = current.parameters_json.get("session_id")
            if (
                not session_id
                or target.parameters_json.get("session_id") != session_id
                or target.status not in ("completed", "queued", "processing")
            ):
                raise HTTPException(409, "Invalid preview")
            entry.generation_id = target.id
            entry.selected_cell = target.parameters_json.get("cell")
        if body.selected_cell is not None and entry.generation_id:
            grid = smart.owned(
                session, entry.brand_id, str(membership.user_id), entry.generation_id
            )
            if grid.parameters_json.get("kind") == "grid":
                asset = session.exec(
                    select(GeneratedAsset).where(
                        GeneratedAsset.generation_request_id == grid.id
                    )
                ).first()
                cells = (
                    asset.integrity_findings_json.get("fidelity", {}).get("cells")
                    if asset
                    else None
                )
                if (
                    cells
                    and len(cells) == 9
                    and smart.cell_status(cells[body.selected_cell]) == "unavailable"
                ):
                    raise HTTPException(
                        422, "Choose another suggestion: product unavailable"
                    )
        fields = body.model_dump(
            exclude={"version", "published", "resume_generation_id"}, exclude_unset=True
        )
        changed = any(
            k in fields and fields[k] != getattr(entry, k)
            for k in ("product_id", "source_image_id", "asset_id", "draft_id")
        )
        if changed and entry.generation_id:
            raise HTTPException(409, "Generation already linked")
        entry.sqlmodel_update(fields)
        if changed:
            validate_source(session, entry, membership.user_id)
    entry.version += 1
    session.commit()
    return cards(session, [entry])[0]


@router.delete("/planner/{entry_id}", status_code=204)
def delete_planner_entry(
    session: SessionDep,
    membership: BrandMembership,
    entry_id: uuid.UUID,
    version: Annotated[int, Query(ge=1)],
) -> Response:
    session.delete(locked_entry(session, membership.brand_id, entry_id, version))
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
        .order_by(
            col(GenerationRequest.updated_at).desc(), col(GenerationRequest.id).desc()
        )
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
