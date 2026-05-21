from datetime import datetime
from math import asin, cos, radians, sin, sqrt
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.exceptions import ConflictError, NotFoundError, ValidationError
from app.models.enums import CourierAvailability, CourierStatus, UserRole
from app.models.user import CourierProfile, User
from app.models.verification import CourierActivationReview
from app.schemas.courier import CourierActivationRequest
from app.services import email_service


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    dlat = radians(lat2 - lat1)
    dlng = radians(lng2 - lng1)
    a = sin(dlat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlng / 2) ** 2
    return 2 * r * asin(sqrt(a))


async def list_pending_couriers(db: AsyncSession) -> list[User]:
    result = await db.execute(
        select(User)
        .options(selectinload(User.courier_profile))
        .join(CourierProfile, CourierProfile.user_id == User.id)
        .where(
            User.role == UserRole.COURIER,
            CourierProfile.status.in_(
                [CourierStatus.PENDING_REVIEW, CourierStatus.INTERVIEW_SCHEDULED]
            ),
        )
        .order_by(User.created_at.asc())
    )
    return list(result.scalars().all())


async def review_courier(
    db: AsyncSession,
    courier_id: int,
    reviewer: User,
    data: CourierActivationRequest,
) -> User:
    result = await db.execute(
        select(User)
        .options(selectinload(User.courier_profile))
        .where(User.id == courier_id, User.role == UserRole.COURIER)
    )
    user = result.scalar_one_or_none()
    if user is None or user.courier_profile is None:
        raise NotFoundError("Kuryer topilmadi.")

    profile = user.courier_profile

    if data.decision == CourierStatus.APPROVED and not user.is_email_verified:
        raise ValidationError("Email tasdiqlanmagan kuryerni tasdiqlab bo'lmaydi.")

    profile.status = data.decision
    if data.decision == CourierStatus.APPROVED:
        user.is_active = True
        profile.activated_by_id = reviewer.id
        profile.activated_at = datetime.utcnow()
    elif data.decision in (CourierStatus.REJECTED, CourierStatus.SUSPENDED):
        user.is_active = False

    review = CourierActivationReview(
        courier_id=user.id,
        reviewer_id=reviewer.id,
        decision=data.decision,
        interview_notes=data.interview_notes,
        interview_called_at=datetime.utcnow() if data.interview_called else None,
    )
    db.add(review)

    await db.commit()
    await db.refresh(user)
    await db.refresh(profile)

    if data.decision in (CourierStatus.APPROVED, CourierStatus.REJECTED):
        await email_service.send_courier_decision_email(
            user.email,
            user.first_name,
            approved=(data.decision == CourierStatus.APPROVED),
            notes=data.interview_notes,
        )

    return user


async def update_availability(db: AsyncSession, courier: User, online: bool) -> CourierProfile:
    result = await db.execute(
        select(CourierProfile).where(CourierProfile.user_id == courier.id)
    )
    profile = result.scalar_one_or_none()
    if profile is None:
        raise NotFoundError("Kuryer profili topilmadi.")
    if profile.status != CourierStatus.APPROVED:
        raise ConflictError("Profil tasdiqlanmagan.")

    profile.availability = (
        CourierAvailability.ONLINE if online else CourierAvailability.OFFLINE
    )
    await db.commit()
    await db.refresh(profile)
    return profile


async def find_nearest_couriers(
    db: AsyncSession, lat: float, lng: float, limit: int = 10
) -> list[tuple[User, CourierProfile, float]]:
    result = await db.execute(
        select(User, CourierProfile)
        .join(CourierProfile, CourierProfile.user_id == User.id)
        .where(
            User.role == UserRole.COURIER,
            User.is_active.is_(True),
            CourierProfile.status == CourierStatus.APPROVED,
            CourierProfile.availability == CourierAvailability.ONLINE,
            CourierProfile.current_latitude.isnot(None),
            CourierProfile.current_longitude.isnot(None),
        )
    )
    rows = result.all()
    enriched: list[tuple[User, CourierProfile, float]] = []
    for user, profile in rows:
        distance = haversine_km(
            float(profile.current_latitude),
            float(profile.current_longitude),
            lat,
            lng,
        )
        enriched.append((user, profile, distance))
    enriched.sort(key=lambda item: item[2])
    return enriched[:limit]
