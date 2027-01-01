import uuid
from datetime import datetime
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlmodel import Session, col, select

from app.modules.content.models import ContentDraft
from app.modules.generations.models import GeneratedAsset, GenerationRequest
from app.modules.products.models import Product, ProductImage

from .models import PlannerEntry, PlannerPublic

TEHRAN = ZoneInfo("Asia/Tehran")


def locked_entry(
    session: Session, brand_id: uuid.UUID, entry_id: uuid.UUID, version: int | None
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


def usable_result(request: GenerationRequest, user_id: uuid.UUID) -> bool:
    params = request.parameters_json
    return (
        request.status == "completed"
        and params.get("kind") != "grid"
        and not params.get("review_required")
        and (
            not params.get("smart_action")
            or params.get("saved") is True
            or params.get("_owner") == str(user_id)
        )
    )


def validate_source(session: Session, entry: PlannerEntry, user_id: uuid.UUID) -> None:
    if entry.draft_id:
        draft = session.get(ContentDraft, entry.draft_id)
        if not draft or draft.brand_id != entry.brand_id:
            raise HTTPException(404, "Content draft not found")
        if entry.asset_id and entry.asset_id != draft.generated_asset_id:
            raise HTTPException(422, "Wrong draft")
    if entry.product_id:
        product = session.get(Product, entry.product_id)
        if (
            not product
            or product.brand_id != entry.brand_id
            or product.status != "active"
        ):
            raise HTTPException(404, "Product not found")
    if entry.source_image_id:
        photo = session.get(ProductImage, entry.source_image_id)
        if not photo or photo.brand_id != entry.brand_id or photo.retired_at:
            raise HTTPException(404, "Image not found")
        if entry.product_id and photo.product_id != entry.product_id:
            raise HTTPException(422, "Invalid source")
    if entry.asset_id:
        asset = session.get(GeneratedAsset, entry.asset_id)
        request = (
            session.get(GenerationRequest, asset.generation_request_id)
            if asset
            else None
        )
        if (
            not request
            or request.brand_id != entry.brand_id
            or not usable_result(request, user_id)
        ):
            raise HTTPException(404, "Image not found")
        if not entry.draft_id:
            entry.draft_id = session.exec(
                select(ContentDraft.id)
                .where(
                    ContentDraft.brand_id == entry.brand_id,
                    ContentDraft.generated_asset_id == entry.asset_id,
                )
                .order_by(col(ContentDraft.created_at), col(ContentDraft.id))
            ).first()

    if entry.draft_id:
        # A reused draft starts with the same approved copy, but subsequent edits
        # and publishing decisions belong to one calendar entry only.
        draft = session.get(
            ContentDraft, entry.draft_id, with_for_update=True, populate_existing=True
        )
        if not draft or draft.brand_id != entry.brand_id:
            raise HTTPException(404, "Content draft not found")
        linked = session.exec(
            select(PlannerEntry.id).where(
                PlannerEntry.brand_id == entry.brand_id,
                PlannerEntry.draft_id == draft.id,
                PlannerEntry.id != entry.id,
            )
        ).first()
        if linked:
            copy = ContentDraft(
                brand_id=entry.brand_id,
                created_by=user_id,
                product_id=draft.product_id,
                generated_asset_id=draft.generated_asset_id,
                caption=draft.caption,
                hashtags=draft.hashtags,
                cta=draft.cta,
            )
            if (
                draft.approved_at
                and draft.approved_by
                and draft.status in ("approved", "published", "publish_failed")
            ):
                copy.status = "approved"
                copy.approved_at = draft.approved_at
                copy.approved_by = draft.approved_by
            session.add(copy)
            session.flush([copy])
            entry.draft_id = copy.id


def ready(status: str | None, integrity: str | None) -> bool:
    return status in ("approved", "published", "publish_failed") and integrity in (
        "passed",
        "needs_review",
    )


def cards(session: Session, entries: list[PlannerEntry]) -> list[PlannerPublic]:
    if not entries:
        return []
    brand = entries[0].brand_id
    now = datetime.now(TEHRAN)
    drafts = {
        d.id: d
        for d in session.exec(
            select(ContentDraft).where(
                ContentDraft.brand_id == brand,
                col(ContentDraft.id).in_([e.draft_id for e in entries if e.draft_id]),
            )
        )
    }
    jobs = {
        g.id: g
        for g in session.exec(
            select(GenerationRequest).where(
                GenerationRequest.brand_id == brand,
                col(GenerationRequest.id).in_(
                    [e.generation_id for e in entries if e.generation_id]
                ),
            )
        )
    }
    asset_ids = [d.generated_asset_id for d in drafts.values()] + [
        e.asset_id for e in entries if e.asset_id
    ]
    assets = {
        a.id: a
        for a in session.exec(
            select(GeneratedAsset)
            .where(
                col(GeneratedAsset.id).in_(asset_ids)
                | col(GeneratedAsset.generation_request_id).in_(list(jobs))
            )
            .order_by(col(GeneratedAsset.created_at))
        )
    }
    results = {a.generation_request_id: a for a in assets.values()}
    photos = {
        p.product_id: p.id
        for p in session.exec(
            select(ProductImage)
            .where(
                ProductImage.brand_id == brand,
                col(ProductImage.retired_at).is_(None),
                col(ProductImage.product_id).in_(
                    [e.product_id for e in entries if e.product_id]
                ),
            )
            .order_by(col(ProductImage.sort_order).desc(), col(ProductImage.is_primary))
        )
    }
    output = []
    for e in entries:
        draft = drafts.get(e.draft_id) if e.draft_id else None
        job = jobs.get(e.generation_id) if e.generation_id else None
        status = draft.status if draft else None
        asset_id = draft.generated_asset_id if draft else e.asset_id
        asset = (
            assets.get(asset_id) if asset_id else results.get(job.id) if job else None
        )
        integrity = asset.integrity_status if asset else None
        late = e.day < now.date() or (
            e.day == now.date()
            and e.planned_time is not None
            and e.planned_time <= now.time()
        )
        output.append(
            PlannerPublic(
                **e.model_dump(),
                draft_status=status,
                ready=bool(draft and draft.approved_at and ready(status, integrity)),
                overdue=late and not e.published_at,
                thumbnail_id=asset.id if asset else None,
                original_id=e.source_image_id or photos.get(e.product_id),
                integrity=integrity,
                generation_status=job.status if job else None,
            )
        )
    return output
