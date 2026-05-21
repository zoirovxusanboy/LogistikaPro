from datetime import datetime
from typing import Optional

from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.exceptions import ConflictError, NotFoundError, ValidationError
from app.models.enums import (
    CourierAvailability,
    CourierStatus,
    NotificationType,
    OrderEventType,
    OrderStatus,
    UserRole,
)
from app.models.notification import Notification
from app.models.order import Order
from app.models.user import CourierProfile, User
from app.services import push_service
from app.services.courier_service import haversine_km
from app.services.realtime import manager as ws_manager


class NearestCourier(BaseModel):
    courier_id: int
    full_name: str
    phone_number: Optional[str]
    vehicle_type: Optional[str]
    vehicle_plate: Optional[str]
    rating: float
    distance_km: float
    current_lat: float
    current_lng: float
    last_location_at: Optional[datetime] = None
    availability: CourierAvailability


async def list_pending_orders(db: AsyncSession) -> list[Order]:
    stmt = (
        select(Order)
        .where(Order.status == OrderStatus.PENDING)
        .order_by(Order.created_at.asc())
    )
    return list((await db.execute(stmt)).scalars().all())


async def list_orders(
    db: AsyncSession, status: Optional[OrderStatus] = None
) -> list[Order]:
    stmt = select(Order).order_by(Order.created_at.desc()).limit(200)
    if status is not None:
        stmt = stmt.where(Order.status == status)
    return list((await db.execute(stmt)).scalars().all())


async def list_couriers(
    db: AsyncSession,
    courier_status: Optional[CourierStatus] = None,
    online_only: bool = False,
) -> list[User]:
    stmt = (
        select(User)
        .options(selectinload(User.courier_profile))
        .join(CourierProfile, CourierProfile.user_id == User.id)
        .where(User.role == UserRole.COURIER)
        .order_by(User.created_at.desc())
    )
    if courier_status is not None:
        stmt = stmt.where(CourierProfile.status == courier_status)
    if online_only:
        stmt = stmt.where(CourierProfile.availability == CourierAvailability.ONLINE)
    return list((await db.execute(stmt)).scalars().all())


async def find_nearest_for_order(
    db: AsyncSession, order_id: int, limit: int = 10
) -> list[NearestCourier]:
    order = (await db.execute(select(Order).where(Order.id == order_id))).scalar_one_or_none()
    if order is None:
        raise NotFoundError("Buyurtma topilmadi.")

    rows = (
        await db.execute(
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
    ).all()

    pickup_lat = float(order.pickup_lat)
    pickup_lng = float(order.pickup_lng)
    enriched: list[NearestCourier] = []
    for user, profile in rows:
        distance = haversine_km(
            float(profile.current_latitude),
            float(profile.current_longitude),
            pickup_lat,
            pickup_lng,
        )
        enriched.append(
            NearestCourier(
                courier_id=user.id,
                full_name=user.full_name,
                phone_number=user.phone_number,
                vehicle_type=profile.vehicle_type,
                vehicle_plate=profile.vehicle_plate,
                rating=float(profile.rating),
                distance_km=round(distance, 2),
                current_lat=float(profile.current_latitude),
                current_lng=float(profile.current_longitude),
                last_location_at=profile.last_location_at,
                availability=profile.availability,
            )
        )

    enriched.sort(key=lambda c: c.distance_km)
    return enriched[:limit]


async def assign_courier(
    db: AsyncSession, order_id: int, courier_id: int, dispatcher: User
) -> Order:
    order = (await db.execute(select(Order).where(Order.id == order_id))).scalar_one_or_none()
    if order is None:
        raise NotFoundError("Buyurtma topilmadi.")
    if order.status not in {OrderStatus.PENDING, OrderStatus.ASSIGNED}:
        raise ConflictError("Bu buyurtmaga kuryer biriktirib bo'lmaydi.")

    courier_row = (
        await db.execute(
            select(User, CourierProfile)
            .join(CourierProfile, CourierProfile.user_id == User.id)
            .where(User.id == courier_id, User.role == UserRole.COURIER)
        )
    ).one_or_none()
    if courier_row is None:
        raise NotFoundError("Kuryer topilmadi.")
    courier, profile = courier_row
    if profile.status != CourierStatus.APPROVED or not courier.is_active:
        raise ValidationError("Kuryer profili tasdiqlanmagan yoki faol emas.")

    order.courier_id = courier.id
    order.assigned_by_id = dispatcher.id
    order.status = OrderStatus.ASSIGNED
    order.assigned_at = datetime.utcnow()

    profile.availability = CourierAvailability.BUSY

    from app.models.order import OrderEvent

    db.add(
        OrderEvent(
            order_id=order.id,
            actor_id=dispatcher.id,
            type=OrderEventType.ASSIGNED,
            message=f"Dispetcher kuryer biriktirdi: {courier.full_name}",
            payload={"courier_id": courier.id},
        )
    )
    db.add(
        Notification(
            user_id=courier.id,
            type=NotificationType.ORDER_ASSIGNED,
            title="Yangi buyurtma sizga biriktirildi",
            body=f"#{order.code} — {order.pickup_address} → {order.dropoff_address}",
            payload={"order_id": order.id, "code": order.code},
        )
    )
    await db.commit()
    await db.refresh(order)

    event_payload = {
        "type": "order.assigned",
        "order_id": order.id,
        "code": order.code,
        "courier_id": courier.id,
        "pickup": {"lat": float(order.pickup_lat), "lng": float(order.pickup_lng)},
        "dropoff": {"lat": float(order.dropoff_lat), "lng": float(order.dropoff_lng)},
        "pickup_address": order.pickup_address,
        "dropoff_address": order.dropoff_address,
    }
    await ws_manager.send_to_user(courier.id, event_payload)
    await ws_manager.send_to_user(order.customer_id, {**event_payload, "type": "order.updated"})
    await ws_manager.broadcast_role("dispatcher", {**event_payload, "type": "order.updated"})
    await push_service.send_to_user(
        db,
        courier.id,
        {
            "title": "Yangi buyurtma",
            "body": f"#{order.code} — {order.pickup_address}",
            "url": f"/courier/orders/{order.id}",
        },
    )
    return order
