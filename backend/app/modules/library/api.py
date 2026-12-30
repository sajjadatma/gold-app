"""Brand library: unified browsing of original and generated creative assets.

Reads across the products and generations modules with brand-scoped
sessions only. Association changes are organizational updates on
brand-owned rows: no regeneration, no file copies, no credits.
"""

import uuid
from datetime import UTC, datetime
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query
from sqlmodel import Session, select

from app.api.deps import SessionDep
from app.modules.brands.deps import BrandMembership
from app.modules.generations.models import GeneratedAsset, GenerationRequest
from app.modules.library.schemas import (
    AttachRequest,
    AttachResult,
    LibraryAssetPublic,
    LibraryAssetsPublic,
)
from app.modules.products.api import get_product_or_404
from app.modules.products.models import Product, ProductImage, ProductStatus
from app.modules.products.service import active_images

# Library browsing over every brand-owned creative asset. The path avoids
# the brand-import assets namespace, which serves imported brand material.
router = APIRouter(prefix="/brands/{brand_id}/library", tags=["Library"])

# Association management is product-scoped: it changes what a product owns.
association_router = APIRouter(prefix="/brands/{brand_id}/products", tags=["Library"])


def _original_public(image: ProductImage) -> LibraryAssetPublic:
    return LibraryAssetPublic(
        kind="original",
        id=image.id,
        product_id=image.product_id,
        content_type=image.content_type,
        width=image.width,
        height=image.height,
        created_at=image.created_at,
        is_primary=image.is_primary,
        retired=image.retired_at is not None,
    )


def _generated_public(asset: GeneratedAsset) -> LibraryAssetPublic:
    return LibraryAssetPublic(
        kind="generated",
        id=asset.id,
        product_id=asset.product_id,
        content_type=asset.content_type,
        width=asset.width,
        height=asset.height,
        created_at=asset.created_at,
        generation_request_id=asset.generation_request_id,
        integrity_status=asset.integrity_status,
    )


def _brand_rows(
    session: Session, brand_id: uuid.UUID
) -> tuple[
    dict[uuid.UUID, ProductImage],
    dict[uuid.UUID, tuple[GeneratedAsset, GenerationRequest]],
]:
    """Brand-owned originals and generated assets, keyed by id.

    Generated assets are brand-scoped through their generation request;
    the request travels with the asset for provenance checks.
    """
    images = session.exec(
        select(ProductImage).where(ProductImage.brand_id == brand_id)
    ).all()
    asset_rows = session.exec(
        select(GeneratedAsset, GenerationRequest)
        .join(
            GenerationRequest,
            GeneratedAsset.generation_request_id == GenerationRequest.id,
        )
        .where(GenerationRequest.brand_id == brand_id)
    ).all()
    originals = {image.id: image for image in images if image.retired_at is None}
    generated = {
        asset.id: (asset, request)
        for asset, request in asset_rows
        if not request.parameters_json.get("smart_action")
        or request.parameters_json.get("saved")
    }
    return originals, generated


@router.get("", response_model=LibraryAssetsPublic)
def read_assets(
    session: SessionDep,
    membership: BrandMembership,
    kind: Literal["original", "generated"] | None = None,
    association: Literal["all", "product", "standalone"] = "all",
    product_id: uuid.UUID | None = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 100,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> LibraryAssetsPublic:
    originals, generated = _brand_rows(session, membership.brand_id)
    items = [_original_public(image) for image in originals.values()]
    items += [_generated_public(asset) for asset, _ in generated.values()]
    items.sort(key=lambda item: item.created_at, reverse=True)
    if kind is not None:
        items = [item for item in items if item.kind == kind]
    if association == "product":
        items = [item for item in items if item.product_id is not None]
        if product_id is not None:
            items = [item for item in items if item.product_id == product_id]
    elif association == "standalone":
        items = [item for item in items if item.product_id is None]
    count = len(items)
    page = items[offset : offset + limit]
    return LibraryAssetsPublic(data=page, count=count)


def _resolve_active_product(
    session: SessionDep, brand_id: uuid.UUID, product_id: uuid.UUID
) -> Product:
    product = get_product_or_404(session, brand_id, product_id)
    if product.status != ProductStatus.ACTIVE.value:
        raise HTTPException(
            status_code=400,
            detail="Restore the product before organizing its images",
        )
    return product


def _ensure_primary(session: Session, product_id: uuid.UUID) -> None:
    """Guarantee a primary image for a product that has active images."""
    remaining = active_images(session, product_id)
    if remaining and not any(image.is_primary for image in remaining):
        remaining[0].is_primary = True
        session.add(remaining[0])


def _brand_generated_asset(
    session: SessionDep, brand_id: uuid.UUID, asset_id: uuid.UUID
) -> GeneratedAsset | None:
    row = session.exec(
        select(GeneratedAsset, GenerationRequest)
        .join(
            GenerationRequest,
            GeneratedAsset.generation_request_id == GenerationRequest.id,
        )
        .where(
            GeneratedAsset.id == asset_id,
            GenerationRequest.brand_id == brand_id,
        )
    ).first()
    return row[0] if row else None


@association_router.post("/{product_id}/assets/attach", response_model=AttachResult)
def attach_assets_to_product(
    session: SessionDep,
    membership: BrandMembership,
    product_id: uuid.UUID,
    payload: AttachRequest,
) -> AttachResult:
    """Associate existing brand assets with a product.

    Organizational only: no generation runs, no credits are consumed and
    no files are copied. Attaching the same asset again is a no-op; an
    identical-hash copy is skipped so products never hold duplicates.
    """
    product = _resolve_active_product(session, membership.brand_id, product_id)

    actives = active_images(session, product.id)
    product_image_ids = {image.id for image in actives}
    product_hashes = {image.content_hash for image in actives}
    has_primary = any(image.is_primary for image in actives)

    attached_originals = 0
    skipped_originals = 0
    source_product_ids: set[uuid.UUID] = set()
    for image_id in dict.fromkeys(payload.original_image_ids):
        image = session.get(ProductImage, image_id)
        if not image or image.brand_id != membership.brand_id:
            raise HTTPException(status_code=404, detail="Image not found")
        if image.id in product_image_ids:
            # Already associated with this product.
            skipped_originals += 1
            continue
        if image.content_hash and image.content_hash in product_hashes:
            # The same photograph is already on the product.
            skipped_originals += 1
            continue
        if image.product_id and image.product_id != product.id:
            source_product_ids.add(image.product_id)
        image.product_id = product.id
        # At most one active primary per product: keep the incumbent.
        image.is_primary = not has_primary
        has_primary = has_primary or image.is_primary
        session.add(image)
        attached_originals += 1

    attached_generated = 0
    for asset_id in dict.fromkeys(payload.generated_asset_ids):
        asset = _brand_generated_asset(session, membership.brand_id, asset_id)
        if asset is None:
            raise HTTPException(status_code=404, detail="Generated asset not found")
        asset.product_id = product.id
        session.add(asset)
        attached_generated += 1

    # A moved image may have been the primary of its previous product.
    for source_product_id in source_product_ids:
        _ensure_primary(session, source_product_id)

    if attached_originals or attached_generated:
        product.updated_at = datetime.now(UTC)
        session.add(product)
    session.commit()
    return AttachResult(
        attached_originals=attached_originals,
        attached_generated=attached_generated,
        skipped_originals=skipped_originals,
        product_id=product.id,
    )


@association_router.delete(
    "/{product_id}/assets/{kind}/{asset_id}",
    status_code=204,
)
def detach_asset_from_product(
    session: SessionDep,
    membership: BrandMembership,
    product_id: uuid.UUID,
    kind: Literal["original", "generated"],
    asset_id: uuid.UUID,
) -> None:
    """Remove an organizational association; provenance and files stay."""
    product = get_product_or_404(session, membership.brand_id, product_id)
    if kind == "original":
        image = session.get(ProductImage, asset_id)
        if not image or image.brand_id != membership.brand_id:
            raise HTTPException(status_code=404, detail="Image not found")
        if image.product_id != product.id:
            raise HTTPException(status_code=404, detail="Image not found")
        was_primary = image.is_primary
        # A detached original becomes a standalone brand source again.
        image.product_id = None
        image.is_primary = True
        session.add(image)
        session.flush()
        if was_primary:
            _ensure_primary(session, product.id)
        session.commit()
        return

    asset = _brand_generated_asset(session, membership.brand_id, asset_id)
    if asset is None:
        raise HTTPException(status_code=404, detail="Generated asset not found")
    if asset.product_id != product.id:
        raise HTTPException(status_code=404, detail="Generated asset not found")
    asset.product_id = None
    session.add(asset)
    session.commit()
