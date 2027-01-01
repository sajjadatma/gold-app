import re
import uuid

from fastapi import APIRouter, HTTPException
from sqlmodel import func, select

from app.api.deps import CurrentUser, SessionDep
from app.models import User
from app.modules.brands.deps import BrandMembership, BrandOwner
from app.modules.brands.kit import active_profile, read_kit, save_kit
from app.modules.brands.models import (
    Brand,
    BrandStatus,
    MemberRole,
    Membership,
    utcnow,
)
from app.modules.brands.pricing import (
    GoldQuote,
    GoldRate,
    PricingPreferences,
    QuoteInput,
    market_rate,
    quote,
)
from app.modules.brands.schemas import (
    BrandCreate,
    BrandKit,
    BrandPublic,
    BrandsPublic,
    BrandUpdate,
    MemberCreate,
    MemberPublic,
    MembersPublic,
    MemberUpdate,
)

router = APIRouter(prefix="/brands", tags=["Brands"])


def _slugify(name: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")[:60] or "brand"
    return f"{base}-{uuid.uuid4().hex[:6]}"


def _brand_public(brand: Brand, role: str) -> BrandPublic:
    return BrandPublic(
        id=brand.id,
        name=brand.name,
        slug=brand.slug,
        status=brand.status,
        content_language=brand.content_language,
        role=MemberRole(role),
        created_at=brand.created_at,
        updated_at=brand.updated_at,
    )


@router.get("", response_model=BrandsPublic)
def read_brands(session: SessionDep, current_user: CurrentUser) -> BrandsPublic:
    memberships = session.exec(
        select(Membership).where(Membership.user_id == current_user.id)
    ).all()
    pairs: list[tuple[Brand, Membership]] = []
    for membership in memberships:
        brand = session.get(Brand, membership.brand_id)
        if brand:
            pairs.append((brand, membership))
    pairs.sort(key=lambda pair: pair[0].created_at)
    data = [_brand_public(brand, membership.role) for brand, membership in pairs]
    return BrandsPublic(data=data, count=len(data))


@router.post("", response_model=BrandPublic)
def create_brand(
    *, session: SessionDep, current_user: CurrentUser, brand_in: BrandCreate
) -> BrandPublic:
    name = brand_in.name.strip()
    if not name:
        raise HTTPException(status_code=422, detail="Brand name is required")
    brand = Brand(
        name=name,
        slug=_slugify(name),
        status=BrandStatus.ACTIVE.value,
        content_language=brand_in.content_language,
    )
    session.add(brand)
    session.flush()
    membership = Membership(
        user_id=current_user.id,
        brand_id=brand.id,
        role=MemberRole.OWNER.value,
    )
    session.add(membership)
    if brand_in.kit and brand_in.kit.logo_id:
        raise HTTPException(422, "New brands require their own logo")
    if brand_in.kit:
        save_kit(session, brand, current_user.id, brand_in.kit)
    session.commit()
    session.refresh(brand)
    return _brand_public(brand, membership.role)


@router.post("/studio", response_model=BrandPublic)
def open_studio(session: SessionDep, current_user: CurrentUser) -> BrandPublic:
    # Standalone uploads still need a private tenant for ownership and credits.
    session.exec(select(User).where(User.id == current_user.id).with_for_update()).one()
    slug = f"studio-{current_user.id.hex}"
    brand = session.exec(select(Brand).where(Brand.slug == slug)).first()
    if not brand:
        brand = Brand(name="استودیوی شخصی", slug=slug)
        session.add(brand)
        session.flush()
        session.add(
            Membership(
                user_id=current_user.id, brand_id=brand.id, role=MemberRole.OWNER.value
            )
        )
        session.commit()
    elif not session.exec(
        select(Membership).where(
            Membership.brand_id == brand.id,
            Membership.user_id == current_user.id,
            Membership.role == MemberRole.OWNER.value,
        )
    ).first():
        raise HTTPException(404, "Workspace unavailable")
    return _brand_public(brand, MemberRole.OWNER.value)


@router.get("/{brand_id}/kit")
def read_brand_kit(session: SessionDep, membership: BrandMembership) -> BrandKit:
    return read_kit(active_profile(session, membership.brand_id))


@router.get("/{brand_id}", response_model=BrandPublic)
def read_brand(session: SessionDep, membership: BrandMembership) -> BrandPublic:
    brand = session.get(Brand, membership.brand_id)
    if not brand:
        raise HTTPException(status_code=404, detail="Brand not found")
    return _brand_public(brand, membership.role)


@router.patch("/{brand_id}", response_model=BrandPublic)
def update_brand(
    *,
    session: SessionDep,
    brand_owner: BrandOwner,
    brand_in: BrandUpdate,
) -> BrandPublic:
    brand = session.exec(
        select(Brand).where(Brand.id == brand_owner.brand_id).with_for_update()
    ).one()
    if "name" in brand_in.model_fields_set and brand_in.name is None:
        raise HTTPException(422, "Brand name is required")
    if brand_in.name is not None:
        if not brand_in.name.strip():
            raise HTTPException(422, "Brand name is required")
        if brand.slug == f"studio-{brand_owner.user_id.hex}":
            brand.slug = _slugify(brand_in.name)
        brand.name = brand_in.name.strip()
    if brand_in.content_language is not None:
        brand.content_language = brand_in.content_language
    if brand_in.kit:
        save_kit(session, brand, brand_owner.user_id, brand_in.kit)
    brand.updated_at = utcnow()
    session.add(brand)
    session.commit()
    session.refresh(brand)
    return _brand_public(brand, brand_owner.role)


@router.get("/{brand_id}/members", response_model=MembersPublic)
def read_members(session: SessionDep, membership: BrandMembership) -> MembersPublic:
    members = session.exec(
        select(Membership).where(Membership.brand_id == membership.brand_id)
    ).all()
    members = sorted(members, key=lambda member: member.created_at)
    data: list[MemberPublic] = []
    for member in members:
        user = session.get(User, member.user_id)
        if not user:
            continue
        data.append(
            MemberPublic(
                id=member.id,
                user_id=member.user_id,
                email=user.email,
                full_name=user.full_name,
                role=MemberRole(member.role),
                created_at=member.created_at,
            )
        )
    return MembersPublic(data=data, count=len(data))


@router.post("/{brand_id}/members", response_model=MemberPublic)
def add_member(
    *,
    session: SessionDep,
    owner: BrandOwner,
    member_in: MemberCreate,
) -> MemberPublic:
    user = session.exec(select(User).where(User.email == member_in.email)).first()
    if not user:
        raise HTTPException(
            status_code=404,
            detail="No user with that email. They must sign up first.",
        )
    existing = session.exec(
        select(Membership).where(
            Membership.brand_id == owner.brand_id,
            Membership.user_id == user.id,
        )
    ).first()
    if existing:
        raise HTTPException(status_code=409, detail="User is already a member")
    member = Membership(
        user_id=user.id,
        brand_id=owner.brand_id,
        role=member_in.role.value,
    )
    session.add(member)
    session.commit()
    session.refresh(member)
    return MemberPublic(
        id=member.id,
        user_id=member.user_id,
        email=user.email,
        full_name=user.full_name,
        role=MemberRole(member.role),
        created_at=member.created_at,
    )


@router.patch("/{brand_id}/members/{membership_id}", response_model=MemberPublic)
def update_member(
    *,
    session: SessionDep,
    owner: BrandOwner,
    membership_id: uuid.UUID,
    member_in: MemberUpdate,
) -> MemberPublic:
    member = session.get(Membership, membership_id)
    if not member or member.brand_id != owner.brand_id:
        raise HTTPException(status_code=404, detail="Membership not found")
    if member.role == MemberRole.OWNER.value and member_in.role != MemberRole.OWNER:
        _ensure_not_last_owner(session, owner.brand_id, member.id)
    member.role = member_in.role.value
    session.add(member)
    session.commit()
    session.refresh(member)
    user = session.get(User, member.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return MemberPublic(
        id=member.id,
        user_id=member.user_id,
        email=user.email,
        full_name=user.full_name,
        role=MemberRole(member.role),
        created_at=member.created_at,
    )


@router.delete("/{brand_id}/members/{membership_id}")
def delete_member(
    *, session: SessionDep, owner: BrandOwner, membership_id: uuid.UUID
) -> dict[str, str]:
    member = session.get(Membership, membership_id)
    if not member or member.brand_id != owner.brand_id:
        raise HTTPException(status_code=404, detail="Membership not found")
    if member.role == MemberRole.OWNER.value:
        _ensure_not_last_owner(session, owner.brand_id, member.id)
    session.delete(member)
    session.commit()
    return {"message": "Membership removed"}


def _ensure_not_last_owner(
    session: SessionDep, brand_id: uuid.UUID, membership_id: uuid.UUID
) -> None:
    owner_count = session.exec(
        select(func.count())
        .select_from(Membership)
        .where(
            Membership.brand_id == brand_id,
            Membership.role == MemberRole.OWNER.value,
        )
    ).one()
    is_owner = session.get(Membership, membership_id)
    if owner_count <= 1 and is_owner and is_owner.role == MemberRole.OWNER.value:
        raise HTTPException(
            status_code=400, detail="A brand must keep at least one owner"
        )


@router.get("/{brand_id}/pricing")
def read_pricing(
    session: SessionDep, membership: BrandMembership
) -> PricingPreferences:
    brand = session.get_one(Brand, membership.brand_id)
    if brand.pricing_preferences:
        return PricingPreferences.model_validate(brand.pricing_preferences)
    return PricingPreferences(
        purity="750",
        fee_type="percentage",
        fee="0",
        profit="0",
        tax="0",
        deduction_type="percentage",
        deduction="0",
        purchases={},
        minutes=10,
    )


@router.put("/{brand_id}/pricing")
def update_pricing(
    session: SessionDep, membership: BrandOwner, data: PricingPreferences
) -> PricingPreferences:
    brand = session.get_one(Brand, membership.brand_id)
    brand.pricing_preferences = data.model_dump()
    session.commit()
    return data


@router.get("/{brand_id}/pricing/rate")
def read_gold_rate(_membership: BrandMembership) -> GoldRate | None:
    return market_rate()


@router.get("/{brand_id}/pricing/history")
def pricing_history(membership: BrandMembership) -> list[GoldQuote]:
    return [GoldQuote.model_validate(row) for row in membership.pricing_history or []]


@router.post("/{brand_id}/pricing/quote")
def price_gold(
    session: SessionDep,
    membership: BrandMembership,
    data: QuoteInput,
    save: bool = False,
) -> GoldQuote:
    brand = session.get_one(Brand, membership.brand_id)
    try:
        result = quote(data, brand.name)
    except ValueError as error:
        raise HTTPException(422, str(error)) from error
    if save:
        session.refresh(membership, with_for_update=True)
        history = membership.pricing_history or []
        if (
            history
            and history[0]["inputs"] == data.model_dump()
            and history[0]["brand"] == brand.name
        ):
            return GoldQuote.model_validate(history[0])
        membership.pricing_history = [result.model_dump(mode="json"), *history[:19]]
        session.commit()
    return result
