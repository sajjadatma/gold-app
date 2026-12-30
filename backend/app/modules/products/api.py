import uuid
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, File, HTTPException, Query, Response, UploadFile
from sqlalchemy.exc import IntegrityError
from sqlmodel import select

from app.api.deps import SessionDep
from app.core.config import settings
from app.modules.brand_import.validation import ValidationError, validate_upload
from app.modules.brands.deps import BrandMembership
from app.modules.products.catalog import (
    _DEFAULT_PAGE_SIZE,
    _MAX_PAGE_SIZE,
    _SORTS,
    _STATUSES,
    CatalogReadiness,
    list_catalog,
)
from app.modules.products.models import (
    Product,
    ProductCategory,
    ProductImage,
    ProductStatus,
    QualityStatus,
)
from app.modules.products.normalization import normalize_sku
from app.modules.products.quality import analyze_product_image
from app.modules.products.schemas import (
    PhotoCheck,
    ProductCatalog,
    ProductCatalogItem,
    ProductCreate,
    ProductImagePublic,
    ProductPublic,
    ProductsPublic,
    ProductUpdate,
)
from app.modules.products.service import (
    creation_request_digest,
    find_duplicate_hash,
    find_existing_product,
    find_standalone_duplicate,
    generate_sku,
    image_content_hash,
    next_sort_order,
    replace_image,
    retire_image,
)
from app.providers.storage import build_storage_key, get_storage

router = APIRouter(prefix="/brands/{brand_id}/products", tags=["Products"])

# Brand-owned source images, standalone or product-bound. Quick Studio
# uploads originals here without any product registration.
brand_images_router = APIRouter(prefix="/brands/{brand_id}/images", tags=["Images"])


def _image_public(image: ProductImage) -> ProductImagePublic:
    return ProductImagePublic(
        id=image.id,
        content_type=image.content_type,
        width=image.width,
        height=image.height,
        is_primary=image.is_primary,
        quality_status=image.quality_status,
        quality_findings_json=image.quality_findings_json,
        retired=image.retired_at is not None,
        created_at=image.created_at,
    )


def _product_public(session: SessionDep, product: Product) -> ProductPublic:
    images = session.exec(
        select(ProductImage).where(ProductImage.product_id == product.id)
    ).all()
    images = sorted(images, key=lambda image: (image.sort_order, image.created_at))
    return ProductPublic(
        id=product.id,
        brand_id=product.brand_id,
        name=product.name,
        sku=product.sku,
        category=product.category,
        metal_type=product.metal_type,
        metal_color=product.metal_color,
        stone_type=product.stone_type,
        description=product.description,
        integrity_notes=product.integrity_notes,
        price_amount=product.price_amount,
        price_currency=product.price_currency,
        manufacturing_fee_type=product.manufacturing_fee_type,
        manufacturing_fee_amount=product.manufacturing_fee_amount,
        tax_type=product.tax_type,
        tax_amount=product.tax_amount,
        weight_grams=_format_weight(product.weight_grams),
        metal_purity=product.metal_purity,
        size=product.size,
        status=product.status,
        deleted_at=product.deleted_at,
        images=[_image_public(image) for image in images],
        created_at=product.created_at,
        updated_at=product.updated_at,
    )


def _format_weight(weight: Decimal | None) -> str | None:
    if weight is None:
        return None
    return f"{weight.normalize():f}"


def get_product_or_404(
    session: SessionDep, brand_id: uuid.UUID, product_id: uuid.UUID
) -> Product:
    product = session.get(Product, product_id)
    if not product or product.brand_id != brand_id:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


def require_available_product(product: Product) -> None:
    if product.status == ProductStatus.DELETED.value:
        raise HTTPException(409, "Restore the product first")


@router.get("", response_model=ProductsPublic)
def read_products(
    session: SessionDep,
    membership: BrandMembership,
    category: Annotated[ProductCategory | None, Query()] = None,
    include_archived: bool = False,
) -> ProductsPublic:
    statement = select(Product).where(Product.brand_id == membership.brand_id)
    if category:
        statement = statement.where(Product.category == category.value)
    if include_archived:
        statement = statement.where(Product.status != ProductStatus.DELETED.value)
    if not include_archived:
        statement = statement.where(Product.status == ProductStatus.ACTIVE.value)
    products = session.exec(statement).all()
    products = sorted(products, key=lambda product: product.created_at, reverse=True)
    data = [_product_public(session, product) for product in products]
    return ProductsPublic(data=data, count=len(data))


@router.get("/catalog", response_model=ProductCatalog)
def read_product_catalog(
    session: SessionDep,
    membership: BrandMembership,
    q: Annotated[str | None, Query(max_length=120)] = None,
    category: Annotated[ProductCategory | None, Query()] = None,
    status: Annotated[str, Query()] = "active",
    readiness: Annotated[str | None, Query()] = None,
    sort: Annotated[str, Query()] = "newest",
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1)] = _DEFAULT_PAGE_SIZE,
) -> ProductCatalog:
    """Lightweight searchable catalog. No AI; safe without any provider."""
    if status not in _STATUSES:
        raise HTTPException(status_code=422, detail="Unknown status filter")
    if sort not in _SORTS:
        raise HTTPException(status_code=422, detail="Unknown sort option")
    if readiness is not None and readiness not in [
        item.value for item in CatalogReadiness
    ]:
        raise HTTPException(status_code=422, detail="Unknown readiness filter")
    items, count, current_page, effective_page_size = list_catalog(
        session,
        membership.brand_id,
        q=q,
        category=category.value if category else None,
        status=status,
        readiness=readiness,
        sort=sort,
        page=page,
        page_size=min(page_size, _MAX_PAGE_SIZE),
    )
    return ProductCatalog(
        data=[ProductCatalogItem.model_validate(item) for item in items],
        count=count,
        page=current_page,
        page_size=effective_page_size,
    )


def _validate_financial_values(fee_type, fee_amount, tax_type, tax_amount):
    for kind, amount in ((fee_type, fee_amount), (tax_type, tax_amount)):
        if (kind is None) != (amount is None):
            raise HTTPException(
                status_code=422,
                detail="Financial type and amount must be provided together",
            )
    if tax_type == "percentage" and tax_amount is not None and tax_amount > 100:
        raise HTTPException(status_code=422, detail="Tax percentage cannot exceed 100")


@router.post("", response_model=ProductPublic)
def create_product(
    *,
    session: SessionDep,
    membership: BrandMembership,
    product_in: ProductCreate,
) -> ProductPublic:
    _validate_financial_values(
        product_in.manufacturing_fee_type,
        product_in.manufacturing_fee_amount,
        product_in.tax_type,
        product_in.tax_amount,
    )
    payload = product_in.model_dump(mode="json", exclude={"creation_request_id"})
    creation_request_id = product_in.creation_request_id
    digest = None
    if creation_request_id is not None:
        digest = creation_request_digest(payload, str(creation_request_id))
        existing = find_existing_product(
            session, membership.brand_id, membership.user_id, creation_request_id
        )
        if existing is not None:
            if existing.creation_request_digest != digest:
                raise HTTPException(
                    status_code=409,
                    detail="This request ID was already used with different data",
                )
            return _product_public(session, existing)

    auto_sku = generate_sku(session, membership.brand_id, product_in.sku)
    product = Product(
        brand_id=membership.brand_id,
        name=product_in.name,
        category=product_in.category.value,
        sku=auto_sku,
        sku_normalized=normalize_sku(auto_sku),
        metal_type=product_in.metal_type,
        metal_color=product_in.metal_color,
        stone_type=product_in.stone_type,
        description=product_in.description,
        integrity_notes=product_in.integrity_notes,
        price_amount=product_in.price_amount,
        price_currency=product_in.price_currency,
        manufacturing_fee_type=product_in.manufacturing_fee_type,
        manufacturing_fee_amount=product_in.manufacturing_fee_amount,
        tax_type=product_in.tax_type,
        tax_amount=product_in.tax_amount,
        weight_grams=(
            Decimal(product_in.weight_grams)
            if product_in.weight_grams is not None
            else None
        ),
        metal_purity=product_in.metal_purity,
        size=product_in.size,
        status=ProductStatus.ACTIVE.value,
        creation_request_id=creation_request_id,
        creation_request_digest=digest,
        created_by_id=membership.user_id,
    )
    try:
        session.add(product)
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        # Either a duplicate SKU (brand-scoped index) or a duplicate creation
        # request: surface a conflict rather than a 500.
        if product.sku_normalized and _is_sku_violation(exc):
            raise HTTPException(
                status_code=409, detail="A product with this SKU already exists"
            ) from exc
        raise HTTPException(
            status_code=409,
            detail="This registration request was already submitted",
        ) from exc
    session.refresh(product)
    return _product_public(session, product)


def _is_sku_violation(exc: IntegrityError) -> bool:
    message = str(getattr(exc, "orig", exc)).lower()
    return "uq_product_brand_sku_normalized" in message


@router.get("/{product_id}", response_model=ProductPublic)
def read_product(
    session: SessionDep, membership: BrandMembership, product_id: uuid.UUID
) -> ProductPublic:
    return _product_public(
        session, get_product_or_404(session, membership.brand_id, product_id)
    )


@router.patch("/{product_id}", response_model=ProductPublic)
def update_product(
    *,
    session: SessionDep,
    membership: BrandMembership,
    product_id: uuid.UUID,
    product_in: ProductUpdate,
) -> ProductPublic:
    product = get_product_or_404(session, membership.brand_id, product_id)
    require_available_product(product)
    updates = product_in.model_dump(exclude_unset=True)
    if "name" in updates and updates["name"] is None:
        # PATCH cannot clear the required product name.
        raise HTTPException(status_code=422, detail="Product name is required")
    _validate_financial_values(
        updates.get("manufacturing_fee_type", product.manufacturing_fee_type),
        updates.get("manufacturing_fee_amount", product.manufacturing_fee_amount),
        updates.get("tax_type", product.tax_type),
        updates.get("tax_amount", product.tax_amount),
    )
    for field_name, value in updates.items():
        if field_name == "category" and value is not None:
            setattr(
                product, field_name, value.value if hasattr(value, "value") else value
            )
        elif field_name == "weight_grams" and value is not None:
            product.weight_grams = Decimal(str(value))
        else:
            setattr(product, field_name, value)
    if "sku" in updates:
        # Keep the normalized uniqueness mirror in sync with PATCHed SKUs.
        product.sku_normalized = normalize_sku(product.sku)
    product.updated_at = datetime.now(UTC)
    try:
        session.add(product)
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        raise HTTPException(
            status_code=409, detail="A product with this SKU already exists"
        ) from exc
    session.refresh(product)
    return _product_public(session, product)


@router.post("/{product_id}/archive", response_model=ProductPublic)
def archive_product(
    session: SessionDep, membership: BrandMembership, product_id: uuid.UUID
) -> ProductPublic:
    product = get_product_or_404(session, membership.brand_id, product_id)
    require_available_product(product)
    product.status = ProductStatus.ARCHIVED.value
    product.updated_at = datetime.now(UTC)
    session.add(product)
    session.commit()
    session.refresh(product)
    return _product_public(session, product)


@router.post("/{product_id}/restore", response_model=ProductPublic)
def restore_product(
    session: SessionDep, membership: BrandMembership, product_id: uuid.UUID
) -> ProductPublic:
    product = session.exec(
        select(Product)
        .where(Product.id == product_id, Product.brand_id == membership.brand_id)
        .with_for_update()
    ).first()
    if not product:
        raise HTTPException(404, "Product not found")
    if product.status == ProductStatus.DELETED.value:
        deleted_at = product.deleted_at
        if not deleted_at or deleted_at.astimezone(UTC) <= datetime.now(
            UTC
        ) - timedelta(days=30):
            raise HTTPException(410, "Recovery period has expired")
        product.status = product.deleted_previous_status or ProductStatus.ACTIVE.value
        product.deleted_at = None
        product.deleted_previous_status = None
    else:
        product.status = ProductStatus.ACTIVE.value
    product.updated_at = datetime.now(UTC)
    session.add(product)
    session.commit()
    session.refresh(product)
    return _product_public(session, product)


@router.delete("/{product_id}", response_model=ProductPublic)
def delete_product(
    session: SessionDep, membership: BrandMembership, product_id: uuid.UUID
) -> ProductPublic:
    product = session.exec(
        select(Product)
        .where(Product.id == product_id, Product.brand_id == membership.brand_id)
        .with_for_update()
    ).first()
    if not product:
        raise HTTPException(404, "Product not found")
    if product.status != ProductStatus.DELETED.value:
        product.deleted_previous_status = product.status
        product.status = ProductStatus.DELETED.value
        product.deleted_at = datetime.now(UTC)
        product.updated_at = product.deleted_at
        session.add(product)
        session.commit()
        session.refresh(product)
    return _product_public(session, product)


@router.delete("/{product_id}/permanent", status_code=204)
def permanently_delete_product(
    session: SessionDep, membership: BrandMembership, product_id: uuid.UUID
) -> Response:
    """Permanently delete a trashed product; brand-owned media remain in the library."""
    product = session.exec(
        select(Product)
        .where(Product.id == product_id, Product.brand_id == membership.brand_id)
        .with_for_update()
    ).first()
    if not product:
        raise HTTPException(404, "Product not found")
    if product.status != ProductStatus.DELETED.value:
        raise HTTPException(409, "Move the product to trash first")
    session.delete(product)
    session.commit()
    return Response(status_code=204)


@router.post("/{product_id}/images", response_model=ProductPublic)
async def upload_product_image(
    session: SessionDep,
    membership: BrandMembership,
    product_id: uuid.UUID,
    file: UploadFile = File(...),
) -> ProductPublic:
    product = get_product_or_404(session, membership.brand_id, product_id)
    require_available_product(product)
    data = await file.read(settings.MAX_IMAGE_BYTES + 1)
    if len(data) > settings.MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image exceeds the size limit")
    try:
        validated = validate_upload(
            file.filename or "product.png", file.content_type, data
        )
    except ValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    if validated.extension not in {".png", ".jpg", ".jpeg", ".webp"}:
        raise HTTPException(
            status_code=400, detail="Product source images must be PNG, JPEG, or WebP"
        )
    try:
        quality = analyze_product_image(validated.data)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    content_hash = image_content_hash(validated.data)
    duplicate = find_duplicate_hash(session, product_id, content_hash)
    if duplicate is not None:
        raise HTTPException(
            status_code=409, detail="This image already exists on the product"
        )

    key = build_storage_key(
        membership.brand_id, f"products/{product_id}", validated.filename
    )
    stored = get_storage().save(key, validated.data, validated.content_type)
    existing = session.exec(
        select(ProductImage).where(ProductImage.product_id == product_id)
    ).all()
    image = ProductImage(
        brand_id=membership.brand_id,
        product_id=product_id,
        sort_order=next_sort_order(session, product_id),
        storage_key=key,
        content_type=stored.content_type,
        width=quality.width,
        height=quality.height,
        is_primary=not any(
            item.is_primary and item.retired_at is None for item in existing
        ),
        quality_status=quality.status or QualityStatus.OK.value,
        quality_findings_json=quality.findings,
        content_hash=content_hash,
    )
    session.add(image)
    product.updated_at = datetime.now(UTC)
    session.add(product)
    session.commit()
    session.refresh(product)
    return _product_public(session, product)


@router.post("/{product_id}/images/{image_id}/primary", response_model=ProductPublic)
def set_primary_image(
    session: SessionDep,
    membership: BrandMembership,
    product_id: uuid.UUID,
    image_id: uuid.UUID,
) -> ProductPublic:
    product = get_product_or_404(session, membership.brand_id, product_id)
    require_available_product(product)
    images = session.exec(
        select(ProductImage).where(ProductImage.product_id == product_id)
    ).all()
    target = next((image for image in images if image.id == image_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Image not found")
    if target.retired_at is not None:
        raise HTTPException(
            status_code=409, detail="A removed image cannot become primary again"
        )
    # Demote every other primary first and flush, so the partial unique index
    # never sees two active primaries mid-flush.
    for image in images:
        if image.is_primary and image.id != target.id:
            image.is_primary = False
            session.add(image)
    session.flush()
    target.is_primary = True
    session.add(target)
    product.updated_at = datetime.now(UTC)
    session.add(product)
    session.commit()
    session.refresh(product)
    return _product_public(session, product)


@router.delete("/{product_id}/images/{image_id}", response_model=ProductPublic)
def retire_product_image(
    session: SessionDep,
    membership: BrandMembership,
    product_id: uuid.UUID,
    image_id: uuid.UUID,
) -> ProductPublic:
    """Soft-remove a source photo; historical references stay resolvable."""
    product = get_product_or_404(session, membership.brand_id, product_id)
    require_available_product(product)
    image = session.get(ProductImage, image_id)
    if not image or image.product_id != product.id:
        raise HTTPException(status_code=404, detail="Image not found")
    if image.retired_at is not None:
        raise HTTPException(status_code=409, detail="Image is already removed")
    retire_image(session, product, image, now=datetime.now(UTC))
    session.commit()
    session.refresh(product)
    return _product_public(session, product)


@router.post("/{product_id}/images/{image_id}/replace", response_model=ProductPublic)
async def replace_product_image(
    session: SessionDep,
    membership: BrandMembership,
    product_id: uuid.UUID,
    image_id: uuid.UUID,
    file: UploadFile = File(...),
) -> ProductPublic:
    """Replace a source photo with a new upload, keeping the old record."""
    product = get_product_or_404(session, membership.brand_id, product_id)
    require_available_product(product)
    old_image = session.get(ProductImage, image_id)
    if not old_image or old_image.product_id != product.id:
        raise HTTPException(status_code=404, detail="Image not found")
    if old_image.retired_at is not None:
        raise HTTPException(status_code=409, detail="Image is already removed")
    data = await file.read(settings.MAX_IMAGE_BYTES + 1)
    if len(data) > settings.MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image exceeds the size limit")
    try:
        validated = validate_upload(
            file.filename or "product.png", file.content_type, data
        )
    except ValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    if validated.extension not in {".png", ".jpg", ".jpeg", ".webp"}:
        raise HTTPException(
            status_code=400, detail="Product source images must be PNG, JPEG, or WebP"
        )
    try:
        quality = analyze_product_image(validated.data)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    content_hash = image_content_hash(validated.data)
    duplicate = find_duplicate_hash(session, product_id, content_hash)
    if duplicate is not None and duplicate.id != old_image.id:
        raise HTTPException(
            status_code=409, detail="This image already exists on the product"
        )

    key = build_storage_key(
        membership.brand_id, f"products/{product_id}", validated.filename
    )
    stored = get_storage().save(key, validated.data, validated.content_type)
    new_image = ProductImage(
        brand_id=membership.brand_id,
        product_id=product_id,
        sort_order=old_image.sort_order,
        storage_key=key,
        content_type=stored.content_type,
        width=quality.width,
        height=quality.height,
        is_primary=False,
        quality_status=quality.status or QualityStatus.OK.value,
        quality_findings_json=quality.findings,
        content_hash=content_hash,
    )
    replace_image(session, product, old_image, new_image, now=datetime.now(UTC))
    session.add(new_image)
    session.commit()
    session.refresh(product)
    return _product_public(session, product)


@router.get("/{product_id}/images/{image_id}/download")
def download_product_image(
    session: SessionDep,
    membership: BrandMembership,
    product_id: uuid.UUID,
    image_id: uuid.UUID,
) -> Response:
    product = get_product_or_404(session, membership.brand_id, product_id)
    image = session.get(ProductImage, image_id)
    if not image or image.product_id != product.id:
        raise HTTPException(status_code=404, detail="Image not found")
    try:
        data = get_storage().read(image.storage_key)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=404, detail="Image object not found") from exc
    return Response(
        content=data,
        media_type=image.content_type,
        headers={
            "Content-Disposition": "inline",
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "private, max-age=300",
        },
    )


def get_brand_image_or_404(
    session: SessionDep, brand_id: uuid.UUID, image_id: uuid.UUID
) -> ProductImage:
    """Resolve a brand-owned source image, standalone or product-bound."""
    image = session.get(ProductImage, image_id)
    if not image or image.brand_id != brand_id:
        raise HTTPException(status_code=404, detail="Image not found")
    return image


@brand_images_router.post("", response_model=ProductImagePublic)
async def upload_brand_image(
    session: SessionDep,
    membership: BrandMembership,
    file: UploadFile = File(...),
) -> ProductImagePublic:
    """Upload a brand-owned original photo without registering a product."""
    data = await file.read(settings.MAX_IMAGE_BYTES + 1)
    if len(data) > settings.MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image exceeds the size limit")
    try:
        validated = validate_upload(
            file.filename or "image.png", file.content_type, data
        )
    except ValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    if validated.extension not in {".png", ".jpg", ".jpeg", ".webp"}:
        raise HTTPException(
            status_code=400, detail="Source images must be PNG, JPEG, or WebP"
        )
    try:
        quality = analyze_product_image(validated.data)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    content_hash = image_content_hash(validated.data)
    if (
        find_standalone_duplicate(session, membership.brand_id, content_hash)
        is not None
    ):
        raise HTTPException(
            status_code=409, detail="This image already exists in your library"
        )

    key = build_storage_key(membership.brand_id, "library", validated.filename)
    stored = get_storage().save(key, validated.data, validated.content_type)
    image = ProductImage(
        brand_id=membership.brand_id,
        product_id=None,
        sort_order=0,
        storage_key=key,
        content_type=stored.content_type,
        width=quality.width,
        height=quality.height,
        is_primary=True,
        quality_status=quality.status or QualityStatus.OK.value,
        quality_findings_json=quality.findings,
        content_hash=content_hash,
    )
    session.add(image)
    session.commit()
    session.refresh(image)
    return _image_public(image)


@brand_images_router.get("/{image_id}/quality")
def check_photo(
    session: SessionDep, membership: BrandMembership, image_id: uuid.UUID
) -> PhotoCheck:
    """Check an immutable original without creating a job or reserving credits."""
    image = get_brand_image_or_404(session, membership.brand_id, image_id)
    if image.retired_at is not None:
        raise HTTPException(404, "Image not found")
    findings = image.quality_findings_json or {}
    width, height = image.width, image.height
    if (
        not width
        or not height
        or "isolated" not in findings
        or "warnings" not in findings
    ):
        try:
            result = analyze_product_image(get_storage().read(image.storage_key))
        except (OSError, ValueError) as exc:
            raise HTTPException(422, "Cannot check photo") from exc
        width, height, findings = result.width, result.height, result.findings
    return PhotoCheck(
        width=width,
        height=height,
        warnings=findings["warnings"],
        isolated=findings["isolated"],
    )


@brand_images_router.get("/{image_id}/download")
def download_brand_image(
    session: SessionDep,
    membership: BrandMembership,
    image_id: uuid.UUID,
) -> Response:
    """Serve any brand-owned source image, standalone or product-bound."""
    image = get_brand_image_or_404(session, membership.brand_id, image_id)
    try:
        data = get_storage().read(image.storage_key)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=404, detail="Image object not found") from exc
    return Response(
        content=data,
        media_type=image.content_type,
        headers={
            "Content-Disposition": "inline",
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "private, max-age=300",
        },
    )


@brand_images_router.delete("/{image_id}", status_code=204)
def retire_brand_image(
    session: SessionDep,
    membership: BrandMembership,
    image_id: uuid.UUID,
) -> None:
    """Soft-remove a standalone original; historical references stay resolvable."""
    image = get_brand_image_or_404(session, membership.brand_id, image_id)
    if image.retired_at is not None:
        raise HTTPException(status_code=409, detail="Image is already removed")
    image.retired_at = datetime.now(UTC)
    image.is_primary = False
    session.add(image)
    session.commit()


@router.post("/{product_id}/images/reorder", response_model=ProductPublic)
def reorder_product_images(
    session: SessionDep,
    membership: BrandMembership,
    product_id: uuid.UUID,
    image_ids: list[uuid.UUID],
) -> ProductPublic:
    """Set the display order of the product's images by explicit id sequence."""
    product = get_product_or_404(session, membership.brand_id, product_id)
    require_available_product(product)
    images = session.exec(
        select(ProductImage).where(ProductImage.product_id == product_id)
    ).all()
    by_id = {image.id: image for image in images}
    unknown = [image_id for image_id in image_ids if image_id not in by_id]
    if unknown:
        raise HTTPException(status_code=404, detail="Image not found")
    missing = sorted(set(by_id) - set(image_ids))
    ordered = list(image_ids) + missing
    for position, image_id in enumerate(ordered):
        by_id[image_id].sort_order = position
        session.add(by_id[image_id])
    product.updated_at = datetime.now(UTC)
    session.add(product)
    session.commit()
    session.refresh(product)
    return _product_public(session, product)
