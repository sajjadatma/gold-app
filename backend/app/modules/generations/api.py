import uuid
from copy import deepcopy
from datetime import UTC, datetime
from typing import Annotated, Any, Literal

from fastapi import APIRouter, HTTPException, Query, Response
from sqlalchemy.exc import OperationalError
from sqlmodel import Session, col, select
from starlette.concurrency import run_in_threadpool

from app.api.deps import CurrentUser, SessionDep
from app.core.config import settings
from app.modules.brand_models.models import BrandModel, BrandModelStatus
from app.modules.brands.deps import BrandMembership
from app.modules.brands.kit import active_profile
from app.modules.brands.models import Brand
from app.modules.content.models import ContentDraft
from app.modules.generations.models import (
    GeneratedAsset,
    GenerationRequest,
    GenerationStatus,
)
from app.modules.generations.pricing import price, tariffs
from app.modules.generations.remote import save_state
from app.modules.generations.schemas import (
    GeneratedAssetPublic,
    GenerationCreate,
    GenerationDetail,
    GenerationPublic,
    GenerationsPublic,
)
from app.modules.generations.service import (
    STARTING_UNITS,
    GenerationError,
    _source_bytes,
    credit_usage,
)
from app.modules.products.models import Product, ProductImage, ProductStatus
from app.modules.zarnegar.calendar import locked_entry, usable_result
from app.providers import kie
from app.providers.ai import image_model_name
from app.providers.storage import StorageError, get_storage
from app.workers.tasks import enqueue_generation

from . import passport, photo, smart
from .schemas import StudioChange, StudioPreferences
from .styles import SCENES, VERSION

router = APIRouter(prefix="/brands/{brand_id}/generations", tags=["Generations"])


def ensure_credit_allowance(
    session: Session,
    brand_id: uuid.UUID,
    units: int,
    *,
    provider: str,
    is_superuser: bool,
) -> None:
    """Both callers hold the brand lock and check the provider balance first."""
    if units == 0 or (provider == "kie" and is_superuser):
        return
    used, in_flight = credit_usage(session, brand_id)
    if used + in_flight + units > STARTING_UNITS:
        raise HTTPException(
            status_code=400,
            detail="You have used all of your studio credits.",
        )


async def _enqueue_or_fail(session: Session, request: GenerationRequest) -> None:
    """Queue the job; turn a queue outage into a retryable failed request."""
    try:
        await enqueue_generation(request.id)
    except Exception:  # noqa: BLE001
        # Eager mode runs the job in its own session: re-read the row before
        # deciding the queue itself failed, so a real job failure keeps its
        # own error message.
        session.refresh(request)
        if request.status == GenerationStatus.QUEUED.value:
            request.status = GenerationStatus.FAILED.value
            request.error_message = "Generation could not be queued. Please retry."
            request.updated_at = datetime.now(UTC)
            save_state(session, request, settlement="released")


def product_views(session: Session, primary: ProductImage) -> list[str]:
    if not primary.product_id:
        return []
    return [
        str(image.id)
        for image in session.exec(
            select(ProductImage)
            .where(
                ProductImage.brand_id == primary.brand_id,
                ProductImage.product_id == primary.product_id,
                ProductImage.id != primary.id,
                col(ProductImage.retired_at).is_(None),
            )
            .order_by(
                col(ProductImage.sort_order),
                col(ProductImage.created_at),
                col(ProductImage.id),
            )
            .limit(4)
        ).all()
    ]


def _owned_edit_source(
    session: Session,
    brand_id: uuid.UUID,
    source_asset_id: uuid.UUID | None,
    user_id: uuid.UUID,
) -> bool:
    if not source_asset_id:
        return False
    image = session.get(ProductImage, source_asset_id)
    if image:
        return image.brand_id == brand_id
    asset = session.get(GeneratedAsset, source_asset_id)
    if asset:
        request = session.get(GenerationRequest, asset.generation_request_id)
        return bool(
            request and request.brand_id == brand_id and usable_result(request, user_id)
        )
    return False


def _asset_public(asset: GeneratedAsset) -> GeneratedAssetPublic:
    return GeneratedAssetPublic(
        id=asset.id,
        content_type=asset.content_type,
        width=asset.width,
        height=asset.height,
        integrity_status=asset.integrity_status,
        integrity_findings_json=asset.integrity_findings_json,
        created_at=asset.created_at,
        product_id=asset.product_id,
    )


def retry_zar(request: GenerationRequest) -> int | None:
    params = request.parameters_json
    job = params.get("_job", {})
    if job.get("sent") and not job.get("task"):
        return None
    if job.get("units") == 0:
        return 0
    calls = 1 if params.get("sheet") else params.get("preview_count", 1)
    rate = tariffs("kie", request.model or "").get(job.get("resolution", "1K"))
    if not rate or rate * calls != job.get("units"):
        return None
    return rate * max(
        0, int(calls) - int(job.get("index", 0)) - int(bool(job.get("task")))
    )


def _request_public(
    session: SessionDep, request: GenerationRequest
) -> GenerationPublic:
    assets = session.exec(
        select(GeneratedAsset).where(GeneratedAsset.generation_request_id == request.id)
    ).all()
    public_params = {
        k: v
        for k, v in request.parameters_json.items()
        if not k.startswith("_") and k not in ("feedback", "review_required")
    }
    job = request.parameters_json.get("_job", {})
    if request.status in ("queued", "processing"):
        calls = (
            1
            if public_params.get("sheet")
            else max(1, public_params.get("preview_count", 1))
        )
        public_params["attempt_at"] = job.get(
            "retried_at", request.created_at.isoformat()
        )
        public_params["stage"] = (
            "queued"
            if request.status == "queued"
            else "finalizing"
            if job.get("finalizing")
            else "generating"
            if job.get("task") or request.provider != "kie"
            else "submitting"
            if job.get("sent")
            else "preparing"
        )
        progress = min(
            99, (100 * job.get("index", 0) + job.get("progress", 0)) // calls
        )
        if progress > 0:
            public_params["progress"] = progress
    if request.status == "failed" and request.provider == "kie":
        public_params["retry_zar"] = retry_zar(request)
    return GenerationPublic(
        id=request.id,
        brand_id=request.brand_id,
        product_id=request.product_id,
        brand_profile_id=request.brand_profile_id,
        brand_model_id=request.brand_model_id,
        mode=request.mode,
        aspect_ratio=request.aspect_ratio,
        status=request.status,
        provider=request.provider,
        model=request.model,
        prompt_version=request.prompt_version,
        parameters_json=public_params,
        error_message=request.error_message,
        created_at=request.created_at,
        updated_at=request.updated_at,
        assets=[_asset_public(asset) for asset in assets],
    )


def _detail(session: SessionDep, request: GenerationRequest) -> GenerationDetail:
    public = _request_public(session, request)
    assets = sorted(public.assets, key=lambda asset: asset.created_at)
    return GenerationDetail(
        **public.model_dump(exclude={"assets"}),
        assets=assets,
    )


def get_request_or_404(
    session: SessionDep, brand_id: uuid.UUID, request_id: uuid.UUID
) -> GenerationRequest:
    request = session.get(GenerationRequest, request_id)
    if not request or request.brand_id != brand_id:
        raise HTTPException(status_code=404, detail="Generation not found")
    return request


@router.get("/styles")
def studio_preferences(
    session: SessionDep, membership: BrandMembership
) -> StudioPreferences:
    brand = session.get(Brand, membership.brand_id)
    assert brand
    return StudioPreferences.model_validate(
        {
            "favorites": membership.studio_favorites or [],
            "default_scene": brand.studio_default,
            "owner": membership.role == "owner",
        }
    )


@router.put("/styles")
def update_studio_preferences(
    session: SessionDep, membership: BrandMembership, change: StudioChange
) -> StudioPreferences:
    if change.action in ("default", "clear"):
        if membership.role != "owner":
            raise HTTPException(403, "Owner role required")
        brand = session.get(Brand, membership.brand_id)
        assert brand
        brand.studio_default = change.scene if change.action == "default" else None
        session.add(brand)
    else:
        session.refresh(membership, with_for_update=True)
        favorites = [x for x in membership.studio_favorites or [] if x != change.scene]
        membership.studio_favorites = (
            [change.scene, *favorites] if change.action == "favorite" else favorites
        )
        session.add(membership)
    session.commit()
    return studio_preferences(session, membership)


def kie_status(required: int) -> int:
    account = kie.balance()
    return int(account["balance"] >= required) if account["available"] else -1


async def check_kie_credit(required: int) -> None:
    status = await run_in_threadpool(kie_status, required)
    if status < 0:
        raise HTTPException(503, "Image balance unavailable")
    if not status:
        raise HTTPException(402, "Insufficient image balance")


@router.get("/pricing")
def studio_pricing(_membership: BrandMembership) -> dict[str, int]:
    high = settings.IMAGE_PROVIDER == "kie" or settings.AI_PROVIDER == "fake"
    rates = tariffs(settings.IMAGE_PROVIDER, settings.KIE_MODEL)
    return {
        **{k: v for k, v in rates.items() if high or k == "1K"},
        **(
            {"kie_ready": kie_status(rates.get("1K", 1))}
            if settings.IMAGE_PROVIDER == "kie"
            else {}
        ),
        "smart_preview": tariffs(settings.IMAGE_PROVIDER, smart.model(False)).get(
            "2K", 0
        )
        if high
        else 0,
        "smart_final": tariffs(settings.IMAGE_PROVIDER, smart.model(True)).get("1K", 0)
        if high
        else 0,
        "limit": min(10, settings.STUDIO_MAX_PREVIEWS),
        "sheet": int(settings.STUDIO_SHEETS and high),
        "portrait2": int(
            settings.IMAGE_PROVIDER != "kie" or settings.KIE_MODEL != "gpt-image-2"
        ),
    }


@router.post("", response_model=GenerationDetail)
async def create_generation(
    *,
    session: SessionDep,
    membership: BrandMembership,
    current_user: CurrentUser,
    request_in: GenerationCreate,
) -> GenerationDetail:
    # Duplicate-submission protection: the same client identity always
    # resolves to the original request, so a lost response or a double
    # click never starts a second job or spends a second credit.
    session.exec(
        select(Brand).where(Brand.id == membership.brand_id).with_for_update()
    ).one()
    if request_in.client_request_id:
        existing = session.exec(
            select(GenerationRequest).where(
                GenerationRequest.brand_id == membership.brand_id,
                GenerationRequest.client_request_id == request_in.client_request_id,
            )
        ).first()
        if existing:
            if existing.parameters_json.get("_owner", str(membership.user_id)) != str(
                membership.user_id
            ):
                raise HTTPException(404, "Request not found")
            return _detail(session, existing)

    entry = (
        locked_entry(
            session,
            membership.brand_id,
            request_in.planner_id,
            request_in.planner_version,
        )
        if request_in.planner_id
        else None
    )
    if entry and (entry.published_at or entry.draft_id or entry.asset_id):
        raise HTTPException(409, "Content already linked")

    def link_job(job: GenerationRequest) -> None:
        if entry:
            entry.generation_id = job.id
            entry.product_id = job.product_id
            source = job.parameters_json.get("source_image_id")
            if source:
                entry.source_image_id = uuid.UUID(str(source))
            entry.selected_cell = (
                job.parameters_json.get("cell")
                if job.parameters_json.get("kind") == "final"
                else None
            )
            entry.version += 1

    plan = request_in.smart
    batch = None
    final = bool(plan and plan.action in ("final", "edit"))
    edit = None
    instruction = (request_in.edit_instruction or "").strip()
    adjustments = plan.adjustments if plan else None
    output_size = None
    if plan:
        if plan.output_width is not None or plan.output_height is not None:
            if (
                plan.action != "start"
                or not plan.output_width
                or not plan.output_height
                or not 9 / 16 <= plan.output_width / plan.output_height <= 16 / 9
            ):
                raise HTTPException(422, "Invalid output dimensions")
            output_size = [plan.output_width, plan.output_height]
        if not request_in.client_request_id or request_in.quoted_units is None:
            raise HTTPException(422, "Missing quote or request identity")
        if plan.action == "edit":
            if (
                not plan.edit_from
                or bool(instruction) == bool(adjustments)
                or len(instruction) > 500
            ):
                raise HTTPException(422, "Choose one edit method")
            edit = smart.owned(
                session, membership.brand_id, str(membership.user_id), plan.edit_from
            )
            origin = edit.parameters_json
            if (
                edit.status != "completed"
                or origin.get("kind") != "final"
                or origin.get("batch_id") != str(plan.batch_id)
                or origin.get("cell") != plan.cell
                or not session.exec(
                    select(GeneratedAsset.id).where(
                        GeneratedAsset.generation_request_id == edit.id
                    )
                ).first()
            ):
                raise HTTPException(422, "Invalid edit source")
        elif plan.edit_from or adjustments:
            raise HTTPException(422, "Invalid edit")
        if plan.new_version and plan.action != "final":
            raise HTTPException(422, "Invalid version")
        if (plan.action in ("similar", "final", "edit")) != (plan.cell is not None):
            raise HTTPException(422, "Invalid cell")
        if plan.action != "start":
            if not plan.batch_id:
                raise HTTPException(422, "Missing batch")
            batch = smart.owned(
                session, membership.brand_id, str(membership.user_id), plan.batch_id
            )
            params = batch.parameters_json
            output_size = params.get("output_size")
            grid = session.exec(
                select(GeneratedAsset).where(
                    GeneratedAsset.generation_request_id == batch.id
                )
            ).first()
            if batch.status != "completed" or params.get("kind") != "grid" or not grid:
                raise HTTPException(422, "Invalid batch")
            if plan.action == "final":
                # The brand row is locked across lookup and reservation, including across tabs.
                prior = session.exec(
                    select(GenerationRequest)
                    .where(
                        GenerationRequest.brand_id == membership.brand_id,
                        GenerationRequest.parameters_json["batch_id"].as_string()
                        == str(batch.id),
                        GenerationRequest.parameters_json["smart_action"].as_string()
                        == "final",
                        GenerationRequest.parameters_json["cell"].as_integer()
                        == plan.cell,
                        GenerationRequest.parameters_json["_owner"].as_string()
                        == str(membership.user_id),
                    )
                    .order_by(GenerationRequest.created_at.desc())  # type: ignore[attr-defined]
                ).all()
                for item in prior:
                    if item.status in ("queued", "processing") or (
                        not plan.new_version
                        and item.status == "completed"
                        and session.exec(
                            select(GeneratedAsset).where(
                                GeneratedAsset.generation_request_id == item.id
                            )
                        ).first()
                    ):
                        link_job(item)
                        if entry:
                            session.commit()
                        return _detail(session, item)
            if plan.action in ("final", "similar") and plan.cell is not None:
                fidelity = grid.integrity_findings_json.get("fidelity", {})
                checks = fidelity.get("cells")
                if (
                    batch.provider == "kie"
                    or batch.prompt_version in ("smart-grid-v7", smart.VERSION)
                    or checks is not None
                ) and (
                    not isinstance(checks, list)
                    or len(checks) != 9
                    or not isinstance(checks[plan.cell], dict)
                    or (checks[plan.cell].get("expert") or {}).get("decision")
                    == "reject"
                    or checks[plan.cell].get("status")
                    not in ("similar", "inconclusive", "preserved")
                ):
                    raise HTTPException(
                        422, "Choose another suggestion: possible product mismatch"
                    )
            request_in.product_id = batch.product_id
            request_in.source_image_id = uuid.UUID(params["source_image_id"])
            request_in.style_notes = params["style_notes"]
            plan.style = params["smart_style"]
            plan.category = params["category"]
        elif not plan.style or plan.batch_id:
            raise HTTPException(422, "Invalid style")
        if edit:
            # A manual crop sets its own size. Continue AI edits in the last saved frame.
            output_size = (
                None if adjustments else edit.parameters_json.get("output_size")
            )
        frame = "1:1"
        if final and output_size:
            ratio = output_size[0] / output_size[1]
            frame = min(
                {"1:1": 1, "9:16": 9 / 16, "4:5": 4 / 5, "16:9": 16 / 9}.items(),
                key=lambda item: max(ratio / item[1], item[1] / ratio),
            )[0]
        request_in = GenerationCreate(
            smart=plan,
            product_id=request_in.product_id,
            source_image_id=request_in.source_image_id,
            additional_image_ids=batch.parameters_json.get("additional_image_ids", [])
            if batch
            else request_in.additional_image_ids,
            style_notes=request_in.style_notes,
            aspect_ratio=frame,
            resolution="1K" if final else "2K",
            client_request_id=request_in.client_request_id,
            quoted_units=request_in.quoted_units,
        )
    parent = None
    if request_in.concept_id:
        concept = session.get(GeneratedAsset, request_in.concept_id)
        if not concept:
            raise HTTPException(404, "Concept not found")
        parent = get_request_or_404(
            session, membership.brand_id, concept.generation_request_id
        )
        if (
            parent.status != "completed"
            or concept.integrity_status not in ("needs_review", "passed")
            or request_in.preview_count != 1
            or request_in.sheet
            or request_in.resolution == "1K"
            or parent.parameters_json.get("kind") != "preview"
        ):
            raise HTTPException(422, "Invalid selection")
        request_in = GenerationCreate.model_validate(
            {
                **{k: v for k, v in parent.parameters_json.items() if v != ""},
                "product_id": parent.product_id,
                "brand_model_id": parent.brand_model_id,
                "mode": parent.mode,
                "aspect_ratio": parent.aspect_ratio,
                "resolution": request_in.resolution,
                "concept_id": concept.id,
                "client_request_id": request_in.client_request_id,
                "preview_count": 1,
                "sheet": False,
                "quoted_units": request_in.quoted_units,
            }
        )
    elif not plan and request_in.resolution != "1K":
        raise HTTPException(422, "Select a preview first")
    if request_in.scene and SCENES[request_in.scene].mode != request_in.mode:
        raise HTTPException(422, "Incompatible scene and photography mode")
    profile = active_profile(session, membership.brand_id)

    product: Product | None = None
    if request_in.product_id:
        product = session.get(Product, request_in.product_id)
        if (
            not product
            or product.brand_id != membership.brand_id
            or product.status != ProductStatus.ACTIVE.value
        ):
            raise HTTPException(status_code=404, detail="Product not found")

    model: BrandModel | None = None
    if request_in.brand_model_id:
        model = session.get(BrandModel, request_in.brand_model_id)
        if not model or model.brand_id != membership.brand_id:
            raise HTTPException(status_code=404, detail="Brand model not found")
        if model.status != BrandModelStatus.READY.value:
            raise HTTPException(status_code=400, detail="Brand model is not ready")
    if request_in.mode == "on_model" and not model:
        raise HTTPException(
            status_code=400, detail="On-model mode requires a brand model"
        )

    parameters: dict[str, Any]
    if request_in.mode == "edit":
        instruction = (request_in.edit_instruction or "").strip()
        if not instruction:
            raise HTTPException(status_code=400, detail="Describe the edit you want")
        if not _owned_edit_source(
            session, membership.brand_id, request_in.source_asset_id, membership.user_id
        ):
            raise HTTPException(status_code=404, detail="Edit source not found")
        parameters = {
            "source_asset_id": str(request_in.source_asset_id or ""),
            "edit_instruction": instruction[:500],
        }
    else:
        if not request_in.source_image_id and not product:
            raise HTTPException(
                status_code=400,
                detail="Select a source image before generating",
            )
        if request_in.source_image_id:
            source_image = session.get(ProductImage, request_in.source_image_id)
            if not source_image or source_image.brand_id != membership.brand_id:
                raise HTTPException(status_code=404, detail="Source image not found")
            if source_image.retired_at is not None:
                raise HTTPException(status_code=400, detail="Source image not found")
            if product and source_image.product_id != product.id:
                raise HTTPException(status_code=400, detail="Source image not found")
        elif product:
            active = [
                image
                for image in session.exec(
                    select(ProductImage).where(ProductImage.product_id == product.id)
                ).all()
                if image.retired_at is None
            ]
            if not active:
                raise HTTPException(
                    status_code=400,
                    detail="Add a source product image before generating",
                )
        parameters = {
            "source_image_id": str(request_in.source_image_id or ""),
            "style_notes": request_in.style_notes[:500],
        }

    if request_in.scene:
        parameters["scene"] = request_in.scene
    if product and request_in.mode != "edit" and not parameters.get("source_image_id"):
        parameters["source_image_id"] = str(
            next((x for x in active if x.is_primary), active[0]).id
        )
    if request_in.mode == "edit":
        asset = session.get(GeneratedAsset, request_in.source_asset_id)
        if asset:
            original = get_request_or_404(
                session, membership.brand_id, asset.generation_request_id
            )
            origin = original.parameters_json
            refs = origin.get("original_image_ids") or (
                [origin["source_image_id"], *origin.get("additional_image_ids", [])]
                if origin.get("source_image_id")
                else []
            )
            if refs:
                parameters["original_image_ids"] = refs
        else:
            primary = session.get(ProductImage, request_in.source_asset_id)
            if primary and primary.product_id:
                parameters["original_image_ids"] = [
                    str(primary.id),
                    *product_views(session, primary),
                ]
    else:
        primary = session.get(ProductImage, uuid.UUID(parameters["source_image_id"]))
        if not primary or primary.brand_id != membership.brand_id:
            raise HTTPException(404, "Source image not found")
        extra = request_in.additional_image_ids
        if extra is None:
            parameters["additional_image_ids"] = (
                product_views(session, primary) if product else []
            )
        else:
            if len(set(extra)) != len(extra) or primary.id in extra:
                raise HTTPException(422, "Duplicate reference image")
            for image_id in extra:
                view = session.get(ProductImage, image_id)
                if (
                    not view
                    or view.brand_id != membership.brand_id
                    or view.retired_at
                    or view.product_id != primary.product_id
                ):
                    raise HTTPException(404, "Reference image not found")
            parameters["additional_image_ids"] = [str(i) for i in extra]
    provider = "kie" if settings.IMAGE_PROVIDER == "kie" else settings.AI_PROVIDER
    model_name = settings.KIE_MODEL if provider == "kie" else image_model_name()
    if plan:
        assert request_in.client_request_id
        if provider not in ("fake", "kie"):
            raise HTTPException(422, "Unsupported provider")
        if provider == "kie":
            model_name = smart.model(final)
        category = (
            product.category
            if not batch and product and product.category in smart.PLACEMENT
            else plan.category
        )
        if plan.style == "model" and not category:
            raise HTTPException(422, "Select jewelry category")
        direction = (
            batch.parameters_json["_direction"]
            if batch
            else {
                "size": product.size if product else None,
                "product": f"{category or 'jewelry'} "
                + (
                    " ".join(
                        filter(
                            None,
                            [
                                product.metal_type,
                                product.metal_color,
                                product.stone_type,
                                product.metal_purity,
                                (product.integrity_notes or "")[:180],
                            ],
                        )
                    )
                    if product
                    else ""
                ),
            }
        )
        parameters.update(
            _direction=direction,
            output_size=output_size,
            smart_style=plan.style,
            smart_action=plan.action,
            category=category,
            cell=plan.cell,
            batch_id=str(batch.id) if batch else None,
            session_id=batch.parameters_json["session_id"]
            if batch
            else str(request_in.client_request_id),
            variation=(
                batch.parameters_json["variation"]
                + 1
                + request_in.client_request_id.int % 8
            )
            % 9
            if batch
            else 0,
        )
        # The worker can isolate a new cutout. Follow-up shots need their
        # parent's clean background, never a rendered piece as a new source.
        if batch and plan.action != "more":
            parameters["strategy"] = (edit or batch).parameters_json.get(
                "strategy", "creative"
            )
    output_ratio: str = request_in.aspect_ratio
    if edit:
        parameters["edit_from"] = str(edit.id)
        if adjustments:
            parameters["adjustments"] = adjustments.model_dump()
            output_ratio = adjustments.ratio
        else:
            parameters["edit_instruction"] = instruction
            output_ratio = edit.aspect_ratio
    resolution = "4K" if request_in.sheet else request_in.resolution
    if model_name == "gpt-image-2" and resolution == "2K" and output_ratio == "4:5":
        raise HTTPException(422, "Unsupported format")
    job = price(
        resolution, request_in.preview_count, request_in.sheet, provider, model_name
    )
    if (
        provider == "kie"
        and parent
        and parent.parameters_json.get("strategy") == "lock"
    ):
        # The worker reuses the stored background without submitting a task.
        job.update(units=0, estimated=0)
    if adjustments:
        job.update(units=0, estimated=0)
    if request_in.quoted_units != job["units"] and (
        request_in.quoted_units is not None or job["units"] != 1
    ):
        raise HTTPException(409, "Refresh price")
    if (
        provider == "kie"
        and job["units"]
        and (
            not settings.KIE_API_KEY
            or settings.TASKS_EAGER
            or not request_in.client_request_id
        )
    ):
        raise HTTPException(503, "Image service unavailable")
    if provider == "kie" and job["units"]:
        await check_kie_credit(job["units"])
    parameters.update(
        _job=job,
        kind="final" if parent or final else "grid" if plan else "preview",
        concept_id=str(request_in.concept_id) if parent else None,
        preview_count=request_in.preview_count,
        sheet=request_in.sheet,
        resolution=resolution,
        credits=job["units"],
    )
    if parent:
        parameters["strategy"] = parent.parameters_json.get("strategy")
    parameters["_owner"] = str(membership.user_id)
    request = GenerationRequest(
        prompt_version=smart.VERSION
        if plan
        else parent.prompt_version
        if parent
        else VERSION
        if request_in.scene
        else "mvp1",
        provider=provider,
        model=model_name,
        brand_id=membership.brand_id,
        product_id=product.id if product else None,
        brand_profile_id=batch.brand_profile_id
        if batch
        else parent.brand_profile_id
        if parent
        else profile.id
        if profile
        else None,
        brand_model_id=model.id if model else None,
        mode=request_in.mode,
        aspect_ratio=output_ratio,
        status=GenerationStatus.QUEUED.value,
        parameters_json=parameters,
        client_request_id=request_in.client_request_id,
    )
    ensure_credit_allowance(
        session,
        membership.brand_id,
        job["units"],
        provider=provider,
        is_superuser=current_user.is_superuser,
    )
    session.add(request)
    if entry:
        session.flush([request])
        link_job(request)
    session.commit()
    session.refresh(request)

    await _enqueue_or_fail(session, request)
    session.expire_all()
    refreshed = session.get(GenerationRequest, request.id)
    if not refreshed:
        raise HTTPException(status_code=500, detail="Generation request lost")
    return _detail(session, refreshed)


@router.get("", response_model=GenerationsPublic)
def read_generations(
    session: SessionDep,
    membership: BrandMembership,
    product_id: uuid.UUID | None = None,
    unassigned: bool = False,
    smart_session: uuid.UUID | None = None,
    limit: Annotated[int, Query(ge=1, le=50)] = 50,
) -> GenerationsPublic:
    statement = select(GenerationRequest).where(
        GenerationRequest.brand_id == membership.brand_id
    )
    if smart_session:
        statement = statement.where(
            GenerationRequest.parameters_json["session_id"].as_string()
            == str(smart_session),
            GenerationRequest.parameters_json["_owner"].as_string()
            == str(membership.user_id),
        )
    if product_id is not None:
        # Product-scoped creative history (bounded to avoid loading the
        # whole brand history on the product page).
        statement = statement.where(GenerationRequest.product_id == product_id)
    elif unassigned:
        # Standalone Quick Studio history: requests with no product context.
        statement = statement.where(GenerationRequest.product_id.is_(None))  # type: ignore[union-attr]
    requests = session.exec(statement).all()
    requests = sorted(requests, key=lambda request: request.created_at, reverse=True)
    if not smart_session:
        requests = requests[:limit]
    data = [_request_public(session, request) for request in requests]
    return GenerationsPublic(data=data, count=len(data))


@router.get("/{request_id}", response_model=GenerationDetail)
def read_generation(
    session: SessionDep, membership: BrandMembership, request_id: uuid.UUID
) -> GenerationDetail:
    return _detail(
        session, get_request_or_404(session, membership.brand_id, request_id)
    )


@router.post("/{request_id}/retry", response_model=GenerationDetail)
async def retry_generation(
    current_user: CurrentUser,
    session: SessionDep,
    membership: BrandMembership,
    request_id: uuid.UUID,
) -> GenerationDetail:
    request = get_request_or_404(session, membership.brand_id, request_id)
    session.exec(
        select(Brand).where(Brand.id == membership.brand_id).with_for_update()
    ).one()
    session.refresh(request, with_for_update=True)
    if request.parameters_json.get("_owner", str(membership.user_id)) != str(
        membership.user_id
    ):
        raise HTTPException(404, "Request not found")
    if request.status != GenerationStatus.FAILED.value:
        raise HTTPException(status_code=400, detail="Only failed generations can retry")
    if request.product_id:
        product = session.get(Product, request.product_id)
        if (
            not product
            or product.brand_id != membership.brand_id
            or product.status != ProductStatus.ACTIVE.value
        ):
            raise HTTPException(
                status_code=400,
                detail="Product must be active to generate. Restore it first.",
            )
    job = request.parameters_json.get("_job", {})
    if job.get("sent") and not job.get("task"):
        raise HTTPException(409, "Submission uncertain")
    if request.provider == "kie":
        remaining = retry_zar(request)
        if remaining is None:
            raise HTTPException(409, "Price changed. Create a new generation.")
        if remaining > 0:
            await check_kie_credit(remaining)
    ensure_credit_allowance(
        session,
        membership.brand_id,
        job.get("units", 1)
        * (request.parameters_json.get("preview_count", 1) - job.get("index", 0))
        // request.parameters_json.get("preview_count", 1),
        provider=request.provider,
        is_superuser=current_user.is_superuser,
    )
    request.parameters_json = {
        **request.parameters_json,
        "_job": {
            **job,
            "settlement": "reserved",
            "started": 0,
            "progress": 0,
            "finalizing": False,
            "retried_at": datetime.now(UTC).isoformat(),
        },
    }
    request.status = GenerationStatus.QUEUED.value
    request.error_message = None
    request.updated_at = datetime.now(UTC)
    session.add(request)
    session.commit()
    await _enqueue_or_fail(session, request)
    session.expire_all()
    refreshed = session.get(GenerationRequest, request.id)
    if not refreshed:
        raise HTTPException(status_code=500, detail="Generation request lost")
    return _detail(session, refreshed)


@router.post("/{request_id}/review")
def review_smart(
    session: SessionDep,
    membership: BrandMembership,
    request_id: uuid.UUID,
    action: Literal["save", "report", "confirm", "recheck"],
) -> GenerationDetail:
    request = smart.owned(
        session, membership.brand_id, str(membership.user_id), request_id
    )
    if (
        not request.parameters_json.get("smart_action")
        or request.status != "completed"
        or request.parameters_json.get("kind")
        != ("grid" if action in ("report", "recheck") else "final")
    ):
        raise HTTPException(422, "Invalid action")
    params = request.parameters_json
    if action == "recheck":
        if request.provider != "kie" or not settings.KIE_PRODUCT_REVIEW:
            raise HTTPException(422, "Review unavailable")
        # Serialize explicit rechecks so two tabs cannot pay for the same review.
        try:
            asset = session.exec(
                select(GeneratedAsset)
                .where(GeneratedAsset.generation_request_id == request.id)
                .with_for_update(nowait=True)
            ).one_or_none()
        except OperationalError as exc:
            if getattr(exc.orig, "sqlstate", None) != "55P03":
                raise
            raise HTTPException(409, "Review in progress") from exc
        if not asset:
            raise HTTPException(404, "Grid missing")
        findings = deepcopy(asset.integrity_findings_json)
        report = findings.get("fidelity", {})
        if report.get("expert_available") is True:
            return _detail(session, request)
        if len(report.get("cells", [])) != 9:
            raise HTTPException(422, "Invalid grid")
        try:
            originals = [
                _source_bytes(session, request.brand_id, uuid.UUID(view))
                for view in [
                    params["source_image_id"],
                    *params.get("additional_image_ids", []),
                ]
            ]
            result = photo.decode(get_storage().read(asset.storage_key))
        except (GenerationError, StorageError) as exc:
            raise HTTPException(409, "Review images unavailable") from exc
        # Recount directly from originals without anchoring on cached counts.
        passport.verify(
            report,
            None,
            originals,
            result,
            category=params.get("category"),
            size=params.get("_direction", {}).get("size"),
        )
        if not report.get("expert_available"):
            raise HTTPException(502, "Review unavailable")
        asset.integrity_findings_json = findings
        session.add(asset)
        session.commit()
        return _detail(session, request)
    if action == "confirm":
        asset = session.exec(
            select(GeneratedAsset).where(
                GeneratedAsset.generation_request_id == request.id
            )
        ).one_or_none()
        if not asset or asset.integrity_status not in ("needs_review", "passed"):
            raise HTTPException(422, "Cannot confirm this image")
        if params.get("reviewed_asset_id") != str(asset.id):
            findings = asset.integrity_findings_json
            quality = findings.get("quality", {})
            if quality.get("status") == "passed" and not findings.get(
                "fidelity", {}
            ).get("findings"):
                asset.integrity_status = "passed"
            asset.integrity_findings_json = {
                **findings,
                "summary": "Manually compared with the original by the creator.",
                "manual_match": True,
            }
            request.parameters_json = {
                **params,
                "reviewed_asset_id": str(asset.id),
                "_reviewed_at": datetime.now(UTC).isoformat(),
                "_reviewed_by": str(membership.user_id),
            }
    else:
        request.parameters_json = {
            **params,
            "saved" if action == "save" else "reported": True,
        }
    session.add(request)
    session.commit()
    return _detail(session, request)


@router.delete("/assets/{asset_id}", status_code=204)
def delete_generated_asset(
    session: SessionDep, membership: BrandMembership, asset_id: uuid.UUID
) -> None:
    asset = session.get(GeneratedAsset, asset_id)
    if not asset:
        raise HTTPException(status_code=404, detail="Generated asset not found")
    request = session.get(GenerationRequest, asset.generation_request_id)
    if not request or request.brand_id != membership.brand_id:
        raise HTTPException(status_code=404, detail="Generated asset not found")
    referenced = session.exec(
        select(ContentDraft).where(ContentDraft.generated_asset_id == asset.id)
    ).first()
    if referenced:
        raise HTTPException(
            status_code=400,
            detail="This image is used by a content draft and cannot be deleted.",
        )
    background = (
        request.parameters_json.get("_job", {})
        .get("backgrounds", {})
        .get(str(asset.id))
    )
    if background:
        get_storage().delete(background)
    get_storage().delete(asset.storage_key)
    session.delete(asset)
    session.commit()


@router.get("/assets/{asset_id}/download")
def download_generated_asset(
    session: SessionDep, membership: BrandMembership, asset_id: uuid.UUID
) -> Response:
    asset = session.get(GeneratedAsset, asset_id)
    if not asset:
        raise HTTPException(status_code=404, detail="Generated asset not found")
    request = session.get(GenerationRequest, asset.generation_request_id)
    if not request or request.brand_id != membership.brand_id:
        raise HTTPException(status_code=404, detail="Generated asset not found")
    try:
        data = get_storage().read(asset.storage_key)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(
            status_code=404, detail="Generated object not found"
        ) from exc
    return Response(
        content=data,
        media_type=asset.content_type,
        headers={
            "Content-Disposition": "inline",
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "private, max-age=300",
        },
    )
