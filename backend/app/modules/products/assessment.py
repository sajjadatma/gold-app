from datetime import UTC, datetime, timedelta

from fastapi import HTTPException
from sqlalchemy.dialects.postgresql import insert
from sqlmodel import Session

from app.core.config import settings
from app.modules.products.models import PhotoAnalysis, ProductImage
from app.modules.products.quality import analyze_product_image
from app.modules.products.schemas import JewelryAssessment, PhotoCheck
from app.modules.products.service import image_content_hash
from app.providers import kie
from app.providers.storage import get_storage


def readiness(short_edge: int, warnings: list[str]) -> int:
    # A suitability rubric, not a calibrated probability. Count correlated issues once.
    size = min(30, round(30 * short_edge / settings.MIN_PHOTO_EDGE))
    focus = 10 if "likely_blurred" in warnings else 30
    light = (
        8
        if {
            "overexposed",
            "underexposed",
            "possible_reflection",
            "low_contrast",
        }.intersection(warnings)
        else 20
    )
    frame = 5 if {"unusable_crop", "boundary_crop"}.intersection(warnings) else 20
    return min(49 if short_edge < 256 else 100, size + focus + light + frame)


def assess_once(
    session: Session, image: ProductImage, digest: str, raw: bytes
) -> PhotoAnalysis:
    key = (image.brand_id, digest)
    # Commit a durable reservation before any provider call, including across tabs.
    claim = (
        insert(PhotoAnalysis)
        .values(
            brand_id=key[0],
            digest=digest,
            model=kie.VISION_MODEL,
            state="processing",
            started=datetime.now(UTC),
        )
        .on_conflict_do_nothing()
        .returning(PhotoAnalysis.digest)
    )
    created = session.execute(claim).scalar_one_or_none()
    session.commit()
    if created is None:
        existing = session.get(PhotoAnalysis, key)
        assert existing
        return existing
    try:
        result = JewelryAssessment.model_validate_json(kie.assess_jewelry(raw))
    except kie.AnalysisNotSent:
        reservation = session.get(PhotoAnalysis, key)
        if reservation:
            session.delete(reservation)
            session.commit()
        raise HTTPException(503, "Image upload unavailable") from None
    except kie.KieError, ValueError:
        # A timeout or malformed response may have incurred a charge.
        result = None
    row = session.get(PhotoAnalysis, key)
    assert row
    row.state = "completed" if result else "uncertain"
    row.result = result.model_dump() if result else None
    session.add(row)
    session.commit()
    session.refresh(row)
    return row


def inspect_photo(
    session: Session, image: ProductImage, *, request_analysis: bool = False
) -> PhotoCheck:
    if image.retired_at is not None:
        raise HTTPException(404, "Image not found")
    findings = image.quality_findings_json or {}
    width, height = image.width, image.height
    raw = None
    digest = image.content_hash
    try:
        if (
            not digest
            or not width
            or not height
            or "isolated" not in findings
            or "warnings" not in findings
        ):
            raw = get_storage().read(image.storage_key)
            digest = image_content_hash(raw)
            result = analyze_product_image(raw)
            width, height, findings = result.width, result.height, result.findings
        row = session.get(PhotoAnalysis, (image.brand_id, digest))
        enabled = settings.IMAGE_PROVIDER == "kie" and bool(settings.KIE_API_KEY)
        if request_analysis and not row and enabled:
            raw = raw or get_storage().read(image.storage_key)
            if image_content_hash(raw) != digest:
                raise HTTPException(409, "Source changed")
            row = assess_once(session, image, digest, raw)
    except (OSError, ValueError) as exc:
        raise HTTPException(422, "Cannot check photo") from exc
    report = PhotoCheck(
        width=width,
        height=height,
        warnings=findings["warnings"],
        isolated=findings["isolated"],
        readiness=readiness(min(width, height), findings["warnings"]),
        analysis_status="available" if enabled else "disabled",
    )
    if row:
        if row.result:
            assessment = JewelryAssessment.model_validate(row.result)
            report.assessment = assessment
            report.score = round(
                (
                    3 * assessment.focus
                    + 2 * assessment.lighting
                    + 2 * assessment.framing
                    + 3 * assessment.detail
                )
                / 10
            )
            if assessment.category == "unknown" or assessment.detail < 30:
                report.score = min(report.score, 49)
            report.analysis_status = "completed"
        elif row.state == "processing" and datetime.now(UTC) - row.started < timedelta(
            minutes=2
        ):
            report.analysis_status = "processing"
        else:
            report.analysis_status = "uncertain"
    return report
