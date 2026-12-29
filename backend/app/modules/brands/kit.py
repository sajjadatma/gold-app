import base64
import io
import re
import uuid

from defusedxml import ElementTree  # type: ignore[import-untyped]
from fastapi import HTTPException
from PIL import Image
from sqlmodel import Session, select

from app.modules.brand_import.intelligence import latest_profile
from app.modules.brand_import.models import (
    AssetType,
    BrandAsset,
    BrandImport,
    BrandProfile,
    ImportStatus,
)
from app.modules.brand_import.service import _store_validated
from app.modules.brand_import.validation import ValidationError, validate_upload
from app.modules.brands.models import Brand, utcnow
from app.modules.brands.schemas import BrandKit, KitInput


def active_profile(session: Session, brand_id: uuid.UUID) -> BrandProfile | None:
    return session.exec(
        select(BrandProfile).where(
            BrandProfile.brand_id == brand_id, BrandProfile.status == "active"
        )
    ).first()


def read_kit(profile: BrandProfile | None) -> BrandKit:
    data = profile.profile_json if profile else {}
    if "kit" in data:
        return BrandKit.model_validate(data["kit"])
    # Only project compatible legacy values. Leave the original profile intact.
    defaults = BrandKit()
    for key, color in zip(
        ("primary", "secondary", "background"), data.get("colors", []), strict=False
    ):
        value = color.get("hex", "")
        if isinstance(value, str) and re.fullmatch(r"#[a-fA-F0-9]{6}", value):
            setattr(defaults, key, value)
    for font in data.get("typography", []):
        family = font.get("family")
        if family in ("Arad", "Vazirmatn"):
            defaults.persian_font = family
        if family in ("Fraunces Variable", "Manrope Variable"):
            defaults.english_font = family
    for logo in data.get("logos", []):
        if logo.get("asset_id"):
            try:
                defaults.logo_id = uuid.UUID(str(logo["asset_id"]))
                break
            except ValueError:
                continue
    return defaults


def validate_logo(url: str) -> tuple[str, str, bytes]:
    header, _, encoded = url.partition(",")
    types = {
        "data:image/png;base64": "logo.png",
        "data:image/svg+xml;base64": "logo.svg",
    }
    if header not in types:
        raise HTTPException(422, "Invalid logo type")
    try:
        raw = base64.b64decode(encoded, validate=True)
        if len(raw) > 2 * 1024 * 1024:
            raise ValueError("Too large")
        filename = types[header]
        if filename == "logo.png":
            with Image.open(io.BytesIO(raw)) as image:
                if (
                    image.format != "PNG"
                    or image.width * image.height > 16000000
                    or getattr(image, "is_animated", False)
                ):
                    raise ValueError("Invalid dimensions or animation")
                image.verify()
            with Image.open(io.BytesIO(raw)) as image:
                image.load()
        else:
            root = ElementTree.fromstring(raw, forbid_dtd=True)
            if len(list(root.iter())) > 10000:
                raise ValueError("Too many SVG elements")
            if root.tag != "{http://www.w3.org/2000/svg}svg":
                raise ValueError("Invalid SVG")
            for element in root.iter():
                tag = element.tag.split("}")[-1].lower()
                if tag not in {
                    "svg",
                    "g",
                    "defs",
                    "path",
                    "circle",
                    "rect",
                    "polygon",
                    "polyline",
                    "ellipse",
                    "line",
                    "title",
                    "desc",
                    "lineargradient",
                    "radialgradient",
                    "stop",
                    "clippath",
                    "text",
                    "tspan",
                }:
                    raise ValueError("Unsafe SVG")
                for key, value in element.attrib.items():
                    attr = key.split("}")[-1].lower()
                    if (
                        attr.startswith("on")
                        or attr in {"href", "src", "style", "base"}
                        or (
                            "url(" in value.lower()
                            and not re.fullmatch(r"url\(#[A-Za-z0-9_-]+\)", value)
                        )
                        or chr(92) in value
                    ):
                        raise ValueError("Unsafe attribute")
        file = validate_upload(filename, None, raw)
        return filename, file.content_type, file.data
    except (
        ValidationError,
        ValueError,
        OSError,
        SyntaxError,
        Image.DecompressionBombError,
        RecursionError,
    ) as error:
        raise HTTPException(422, "Invalid logo") from error


def save_kit(
    session: Session, brand: Brand, user_id: uuid.UUID, fields: KitInput
) -> None:
    active = active_profile(session, brand.id)
    base = read_kit(active) if active else BrandKit()
    kit = base.model_copy(
        update=fields.model_dump(exclude={"logo"}, exclude_unset=True)
    )
    if fields.logo is not None:
        filename, mime, logo_bytes = validate_logo(fields.logo)
        batch = BrandImport(
            brand_id=brand.id,
            created_by=user_id,
            status=ImportStatus.COMPLETED.value,
            uploaded_file_count=1,
            processed_file_count=1,
        )
        session.add(batch)
        session.flush()
        asset = _store_validated(
            session,
            brand.id,
            batch.id,
            filename,
            logo_bytes,
            AssetType.LOGO.value,
            mime,
            {},
        )
        kit.logo_id = asset.id
    elif kit.logo_id and kit.logo_id != base.logo_id:
        raise HTTPException(422, "Invalid logo asset")
    elif kit.logo_id:
        logo = session.get(BrandAsset, kit.logo_id)
        if (
            not logo
            or logo.brand_id != brand.id
            or not logo.is_active
            or logo.content_type not in {"image/png", "image/svg+xml"}
        ):
            raise HTTPException(422, "Invalid logo asset")

    # A generation keeps this version, including its private asset references.
    latest = latest_profile(session, brand.id)
    data = dict(active.profile_json) if active else {}
    data.update(
        kit=kit.model_dump(mode="json"),
        identity={**data.get("identity", {}), "brand_name": brand.name},
        colors=[{"hex": kit.primary}, {"hex": kit.secondary}, {"hex": kit.background}],
        typography=[
            {"family": kit.persian_font, "role": "fa"},
            {"family": kit.english_font, "role": "en"},
        ],
        logos=[{"asset_id": str(kit.logo_id)}] if kit.logo_id else [],
    )
    if active:
        active.status = "archived"
        active.updated_at = utcnow()
        session.add(active)
        session.flush()
    session.add(
        BrandProfile(
            brand_id=brand.id,
            version=latest.version + 1 if latest else 1,
            status="active",
            activated_at=utcnow(),
            profile_json=data,
        )
    )
