import uuid
from datetime import UTC, datetime
from typing import Annotated, Any

from fastapi import APIRouter, HTTPException, Query, Response
from sqlmodel import Session, select

from app.api.deps import SessionDep
from app.modules.brand_import.models import BrandProfile, ProfileStatus
from app.modules.brand_models.models import BrandModel, BrandModelStatus
from app.modules.brands.deps import BrandMembership
from app.modules.brands.models import Brand
from app.modules.content.models import ContentDraft
from app.modules.generations.models import (
    GeneratedAsset,
    GenerationRequest,
    GenerationStatus,
)
from app.modules.generations.schemas import (
    GeneratedAssetPublic,
    GenerationCreate,
    GenerationDetail,
    GenerationPublic,
    GenerationsPublic,
)
from app.modules.generations.service import (
    STARTING_UNITS,
    credit_usage,
)
from app.modules.products.models import Product, ProductImage, ProductStatus
from app.providers.storage import get_storage
from app.workers.tasks import enqueue_generation

router = APIRouter(prefix="/brands/{brand_id}/generations", tags=["Generations"])


def ensure_credit_allowance(session: Session, brand_id: uuid.UUID) -> None:
    """Serialize on the brand row, then reject when the allowance is exhausted.

    The row lock makes simultaneous creates take turns: the second one sees
    the first request's in-flight row and is rejected before spending money.
    """
    session.exec(select(Brand).where(Brand.id == brand_id).with_for_update()).one()
    used, in_flight = credit_usage(session, brand_id)
    if used + in_flight >= STARTING_UNITS:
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
            session.add(request)
            session.commit()


def _owned_edit_source(
    session: Session, brand_id: uuid.UUID, source_asset_id: uuid.UUID | None
) -> bool:
    if not source_asset_id:
        return False
    image = session.get(ProductImage, source_asset_id)
    if image:
        return image.brand_id == brand_id
    asset = session.get(GeneratedAsset, source_asset_id)
    if asset:
        request = session.get(GenerationRequest, asset.generation_request_id)
        return bool(request and request.brand_id == brand_id)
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


def _request_public(
    session: SessionDep, request: GenerationRequest
) -> GenerationPublic:
    assets = session.exec(
        select(GeneratedAsset).where(
            GeneratedAsset.generation_request_id == request.id
        )
    ).all()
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
        parameters_json=request.parameters_json,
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


@router.post("", response_model=GenerationDetail)
async def create_generation(
    *, session: SessionDep, membership: BrandMembership, request_in: GenerationCreate
) -> GenerationDetail:
    # Duplicate-submission protection: the same client identity always
    # resolves to the original request, so a lost response or a double
    # click never starts a second job or spends a second credit.
    if request_in.client_request_id:
        existing = session.exec(
            select(GenerationRequest).where(
                GenerationRequest.brand_id == membership.brand_id,
                GenerationRequest.client_request_id == request_in.client_request_id,
            )
        ).first()
        if existing:
            return _detail(session, existing)

    # An active brand profile is required for product flows; standalone
    # generation falls back to neutral defaults when none is activated yet.
    profile = session.exec(
        select(BrandProfile).where(
            BrandProfile.brand_id == membership.brand_id,
            BrandProfile.status == ProfileStatus.ACTIVE.value,
        )
    ).first()
    if not profile and request_in.product_id:
        raise HTTPException(
            status_code=400, detail="Activate a brand profile before generating"
        )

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
        raise HTTPException(status_code=400, detail="On-model mode requires a brand model")

    if request_in.mode == "edit":
        instruction = (request_in.edit_instruction or "").strip()
        if not instruction:
            raise HTTPException(
                status_code=400, detail="Describe the edit you want"
            )
        if not _owned_edit_source(session, membership.brand_id, request_in.source_asset_id):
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
                raise HTTPException(
                    status_code=400, detail="Source image not found"
                )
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
        parameters: dict[str, Any] = {
            "source_image_id": str(request_in.source_image_id or ""),
            "style_notes": request_in.style_notes[:500],
        }

    request = GenerationRequest(
        brand_id=membership.brand_id,
        product_id=product.id if product else None,
        brand_profile_id=profile.id if profile else None,
        brand_model_id=model.id if model else None,
        mode=request_in.mode,
        aspect_ratio=request_in.aspect_ratio,
        status=GenerationStatus.QUEUED.value,
        parameters_json=parameters,
        client_request_id=request_in.client_request_id,
    )
    ensure_credit_allowance(session, membership.brand_id)
    session.add(request)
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
    limit: Annotated[int, Query(ge=1, le=50)] = 50,
) -> GenerationsPublic:
    statement = select(GenerationRequest).where(
        GenerationRequest.brand_id == membership.brand_id
    )
    if product_id is not None:
        # Product-scoped creative history (bounded to avoid loading the
        # whole brand history on the product page).
        statement = statement.where(GenerationRequest.product_id == product_id)
    elif unassigned:
        # Standalone Quick Studio history: requests with no product context.
        statement = statement.where(GenerationRequest.product_id.is_(None))  # type: ignore[attr-defined]
    requests = session.exec(statement).all()
    requests = sorted(requests, key=lambda request: request.created_at, reverse=True)
    requests = requests[:limit]
    data = [_request_public(session, request) for request in requests]
    return GenerationsPublic(data=data, count=len(data))


@router.get("/{request_id}", response_model=GenerationDetail)
def read_generation(
    session: SessionDep, membership: BrandMembership, request_id: uuid.UUID
) -> GenerationDetail:
    return _detail(session, get_request_or_404(session, membership.brand_id, request_id))


@router.post("/{request_id}/retry", response_model=GenerationDetail)
async def retry_generation(
    session: SessionDep, membership: BrandMembership, request_id: uuid.UUID
) -> GenerationDetail:
    request = get_request_or_404(session, membership.brand_id, request_id)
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
    ensure_credit_allowance(session, membership.brand_id)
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
        raise HTTPException(status_code=404, detail="Generated object not found") from exc
    return Response(
        content=data,
        media_type=asset.content_type,
        headers={
            "Content-Disposition": "inline",
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "private, max-age=300",
        },
    )
