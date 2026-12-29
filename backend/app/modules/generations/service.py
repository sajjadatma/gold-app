import io
import uuid
from datetime import UTC, datetime
from typing import Any

from PIL import Image
from sqlalchemy import func
from sqlmodel import Session, col, select

from app.core.config import settings
from app.modules.brand_import.models import BrandProfile
from app.modules.brand_models.models import BrandModel, BrandModelReference
from app.modules.generations.models import (
    GeneratedAsset,
    GenerationMode,
    GenerationRequest,
    GenerationStatus,
    IntegrityStatus,
)
from app.modules.products.models import Product, ProductImage, ProductStatus
from app.providers.ai import AIProviderError, generate_image, image_model_name
from app.providers.storage import build_storage_key, get_storage


class GenerationError(Exception):
    pass


# Each brand starts with a fixed allowance; one credit is consumed per
# completed generation image.
STARTING_UNITS = 100


def credit_usage(session: Session, brand_id: uuid.UUID) -> tuple[int, int]:
    """Return (completed, in_flight) generation counts for a brand."""
    used = session.exec(
        select(func.count())
        .select_from(GenerationRequest)
        .where(
            GenerationRequest.brand_id == brand_id,
            GenerationRequest.status == GenerationStatus.COMPLETED.value,
        )
    ).one()
    in_flight = session.exec(
        select(func.count())
        .select_from(GenerationRequest)
        .where(
            GenerationRequest.brand_id == brand_id,
            col(GenerationRequest.status).in_(
                [GenerationStatus.QUEUED.value, GenerationStatus.PROCESSING.value]
            ),
        )
    ).one()
    return used, in_flight


# Fixed product-lock prompt appended last to every image prompt so scene
# instructions never win over keeping the jewelry piece unchanged.
PRODUCT_LOCK_PROMPT = (
    "PRODUCT LOCK — highest priority: the jewelry piece from the source image "
    "must stay exactly unchanged. Reproduce the same silhouette, proportions, "
    "metal color and finish, band thickness, prong count and shape, stone "
    "count, stone size, stone cut, stone color, setting, engravings and "
    "hallmarks. Do not redraw, redesign, resize, reposition, replace, add or "
    "remove any part of the product. Change ONLY the background, surface, "
    "lighting, shadows and surroundings requested by the scene description. "
    "If any instruction conflicts with keeping the product unchanged, the "
    "product stays unchanged."
)


def build_prompt(
    mode: str,
    profile_json: dict[str, Any],
    product: Product | None,
    model: BrandModel | None,
    style_notes: str,
) -> str:
    identity = profile_json.get("identity", {})
    photography = profile_json.get("photography", {})
    graphic = profile_json.get("graphic_system", {})
    sections: list[str] = []
    # Kit text, logo, fonts and swatches are rendered only after photography.
    if "kit" in profile_json:
        identity = {}
        photography = {}
        graphic = {}
    if identity or photography:
        camera = (
            f"Photography rules: lighting={photography.get('lighting', [])}, "
            f"backgrounds={photography.get('backgrounds', [])}, "
            f"composition={photography.get('composition', [])}, "
            f"contrast={photography.get('contrast', '')}, "
            f"avoid={photography.get('prohibited_styles', [])}."
        )
        sections.append(
            f"Brand: {identity.get('brand_name', '')}. "
            f"Tagline: {identity.get('tagline', '')}. "
            f"Positioning: {identity.get('positioning', '')}. "
            f"Colors: {profile_json.get('colors', [])}. {camera}"
        )
    if product is not None:
        product_text = (
            f"Product: {product.name}. Category: {product.category}. "
            f"Metal: {product.metal_type or 'unknown'} / {product.metal_color or 'unknown'}. "
            f"Stone: {product.stone_type or 'unknown'}. "
            f"Notes: {product.integrity_notes or 'none'}."
        )
        sections.append(product_text)
    mode_text = {
        GenerationMode.STUDIO.value: (
            "Create a high-end studio product photograph of this exact jewelry piece."
        ),
        GenerationMode.ON_MODEL.value: (
            "Place this exact jewelry piece on the provided brand model. "
            "Keep the model's canonical appearance consistent."
        ),
        GenerationMode.CAMPAIGN.value: (
            "Create a branded campaign advertising image featuring this exact jewelry piece. "
            f"Use the brand graphic system: {graphic}."
        ),
    }.get(mode, "Create a professional jewelry image.")
    sections.append(mode_text)
    if model:
        sections.append(f"Model direction: {model.name} — {model.config_json}.")
    sections.append(f"Additional direction: {style_notes or 'none'}.")
    sections.append(PRODUCT_LOCK_PROMPT)
    return " ".join(section for section in sections if section)


def build_edit_prompt(
    profile_json: dict[str, Any],
    product: Product | None,
    instruction: str,
) -> str:
    identity = {} if "kit" in profile_json else profile_json.get("identity", {})
    brand_text = f" Brand: {identity.get('brand_name', '')}." if identity else ""
    product_text = f" Product: {product.name}." if product is not None else ""
    return (
        f"Edit this exact jewelry photograph. Instruction: {instruction}."
        f"{brand_text}{product_text} {PRODUCT_LOCK_PROMPT}"
    )


def _source_bytes(
    session: Session, brand_id: uuid.UUID, source_image_id: uuid.UUID
) -> bytes:
    """Read the submitted source photo for a generation, standalone or not."""
    image = session.get(ProductImage, source_image_id)
    if image and image.brand_id == brand_id:
        return get_storage().read(image.storage_key)
    raise GenerationError("Source image not found")


def _pick_primary_image(session: Session, product_id: uuid.UUID) -> ProductImage:
    """Fallback for requests submitted without an explicit source image."""
    images = session.exec(
        select(ProductImage).where(ProductImage.product_id == product_id)
    ).all()
    active = [image for image in images if image.retired_at is None]
    if not active:
        raise GenerationError("Product has no source image")
    primary = next((image for image in active if image.is_primary), None)
    return primary or active[0]


def _edit_source_bytes(
    session: Session, brand_id: uuid.UUID, source_asset_id: uuid.UUID
) -> bytes:
    """Read a brand-owned product image or generated asset for edit mode."""
    image = session.get(ProductImage, source_asset_id)
    if image:
        if image.brand_id == brand_id:
            return get_storage().read(image.storage_key)
    asset = session.get(GeneratedAsset, source_asset_id)
    if asset:
        request = session.get(GenerationRequest, asset.generation_request_id)
        if request and request.brand_id == brand_id:
            return get_storage().read(asset.storage_key)
    raise GenerationError("Edit source not found")


# Manual fidelity review is a product decision (MVP1): automatic AI
# verification is not used, so every freshly generated asset starts out
# flagged for human comparison before Owner approval.
MANUAL_REVIEW_FINDINGS: dict[str, Any] = {
    "summary": (
        "Manual fidelity review required. Compare the generated image with "
        "the product's source photograph: metal color, stone count and "
        "arrangement, shape, engravings, surface details and proportions."
    ),
    "checks": [],
    "confidence": None,
}


def run_generation(session: Session, request_id: uuid.UUID) -> GenerationRequest:
    request = session.get(GenerationRequest, request_id)
    if not request:
        raise GenerationError("Generation request not found")
    # Product and profile context are both optional for standalone
    # generations; whatever was pinned at submission stays authoritative.
    product = session.get(Product, request.product_id) if request.product_id else None
    profile = (
        session.get(BrandProfile, request.brand_profile_id)
        if request.brand_profile_id
        else None
    )
    if request.product_id and not product:
        raise GenerationError("Generation inputs are missing")
    if product and product.status != ProductStatus.ACTIVE.value:
        # Archived between queueing and execution: fail instead of silently
        # generating for a product the merchant removed from the catalog.
        request.status = GenerationStatus.FAILED.value
        request.error_message = "Product is archived. Restore it before generating."
        request.updated_at = datetime.now(UTC)
        session.add(request)
        session.commit()
        raise GenerationError(request.error_message)
    if request.brand_profile_id and not profile:
        raise GenerationError("Generation inputs are missing")
    model = (
        session.get(BrandModel, request.brand_model_id)
        if request.brand_model_id
        else None
    )

    request.status = GenerationStatus.PROCESSING.value
    request.error_message = None
    request.updated_at = datetime.now(UTC)
    session.add(request)
    session.commit()

    try:
        parameters = request.parameters_json or {}
        if request.mode == GenerationMode.EDIT.value:
            source_bytes = _edit_source_bytes(
                session,
                request.brand_id,
                uuid.UUID(parameters["source_asset_id"]),
            )
            sources = [source_bytes]
            prompt = build_edit_prompt(
                profile.profile_json if profile else {},
                product,
                str(parameters.get("edit_instruction", "")),
            )
        else:
            submitted = parameters.get("source_image_id")
            if submitted:
                # The exact photo submitted with the request; retirement or
                # replacement afterwards never changes what this job reads.
                source_bytes = _source_bytes(
                    session, request.brand_id, uuid.UUID(submitted)
                )
            else:
                if not product:
                    raise ValueError("Missing generation source")
                source_image = _pick_primary_image(session, product.id)
                source_bytes = get_storage().read(source_image.storage_key)
            sources = [source_bytes]
            if model:
                references = session.exec(
                    select(BrandModelReference).where(
                        BrandModelReference.brand_model_id == model.id,
                        BrandModelReference.is_canonical.is_(True),  # type: ignore[attr-defined]
                    )
                ).all()
                if references:
                    sources.append(get_storage().read(references[0].storage_key))

            direction = str(parameters.get("style_notes", ""))
            if parameters.get("visual_style"):
                direction = (
                    f"{parameters['visual_style']} jewelry photography. {direction}"
                )
            prompt = build_prompt(
                request.mode,
                profile.profile_json if profile else {},
                product,
                model,
                direction,
            )
        image_bytes = generate_image(prompt, sources, request.aspect_ratio)
        with Image.open(io.BytesIO(image_bytes)) as image:
            width, height = image.size
        key = build_storage_key(
            request.brand_id, f"generations/{request.id}", "result.png"
        )
        get_storage().save(key, image_bytes, "image/png")
        asset = GeneratedAsset(
            generation_request_id=request.id,
            # Current association mirrors the request context at completion;
            # later organization happens through explicit attach/detach.
            product_id=request.product_id,
            storage_key=key,
            content_type="image/png",
            width=width,
            height=height,
            integrity_status=IntegrityStatus.PENDING.value,
        )
        session.add(asset)
        session.flush()
        _apply_integrity(asset)
        request.status = GenerationStatus.COMPLETED.value
        request.provider = settings.AI_PROVIDER
        request.model = image_model_name()
        request.parameters_json = {**parameters, "prompt": prompt[:4000]}
        request.updated_at = datetime.now(UTC)
        session.add(request)
        session.commit()
        session.refresh(request)
        return request
    except Exception as exc:  # noqa: BLE001
        request.status = GenerationStatus.FAILED.value
        if isinstance(exc, AIProviderError):
            request.error_message = str(exc)
        else:
            request.error_message = "Image generation failed. Please retry."
        request.updated_at = datetime.now(UTC)
        session.add(request)
        session.commit()
        raise GenerationError(request.error_message) from exc


def _apply_integrity(asset: GeneratedAsset) -> None:
    """Flag the asset for manual comparison; no automatic AI verification."""
    asset.integrity_status = IntegrityStatus.NEEDS_REVIEW.value
    asset.integrity_findings_json = MANUAL_REVIEW_FINDINGS
