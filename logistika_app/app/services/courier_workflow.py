from datetime import datetime
from decimal import Decimal
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.exceptions import ConflictError, ForbiddenError, NotFoundError
from app.models.enums import (
    CourierAvailability,
    CourierStatus,
    NotificationType,
    OrderEventType,
    OrderStatus,
)
from app.models.notification import CourierLocationLog, Notification
from app.models.order import Order, OrderEvent
from app.models.user import CourierProfile, User
from app.schemas.courier import CourierLocationPing
from app.services import push_service
from app.services.realtime import manager as ws_manager


_ALLOWED_TRANSITIONS: dict[OrderStatus, OrderStatus] = {
    OrderStatus.ASSIGNED: OrderStatus.PICKED_UP,
    OrderStatus.PICKED_UP: OrderStatus.IN_PROGRESS,
    OrderStatus.IN_PROGRESS: OrderStatus.DELIVERED,
    OrderStatus.DELIVERED: OrderStatus.COMPLETED,
}


async def _get_courier_profile(db: AsyncSession, user_id: int) -> CourierProfile:
    result = await db.execute(
        select(CourierProfile).where(CourierProfile.user_id == user_id)
    )
    profile = result.scalar_one_or_none()
    if profile is None:
        raise NotFoundError("Kuryer profili topilmadi.")
    return profile


async def _get_courier_order(
    db: AsyncSession, order_id: int, courier: User
) -> Order:
    result = await db.execute(
        select(Order).options(selectinload(Order.events)).where(Order.id == order_id)
    )
    order = result.scalar_one_or_none()
    if order is None:
        raise NotFoundError("Buyurtma topilmadi.")
    if order.courier_id != courier.id:
        raise ForbiddenError("Bu buyurtma sizga biriktirilmagan.")
    return order


async def list_active_orders(db: AsyncSession, courier: User) -> list[Order]:
    stmt = (
        select(Order)
        .where(
            Order.courier_id == courier.id,
            Order.status.in_(
                [
                    OrderStatus.ASSIGNED,
                    OrderStatus.PICKED_UP,
                    OrderStatus.IN_PROGRESS,
                    OrderStatus.DELIVERED,
                ]
            ),
        )
        .order_by(Order.assigned_at.desc())
    )
    return list((await db.execute(stmt)).scalars().all())


async def list_history(db: AsyncSession, courier: User, limit: int = 50) -> list[Order]:
    stmt = (
        select(Order)
        .where(
            Order.courier_id == courier.id,
            Order.status.in_([OrderStatus.COMPLETED, OrderStatus.CANCELLED]),
        )
        .order_by(Order.completed_at.desc().nulls_last())
        .limit(limit)
    )
    return list((await db.execute(stmt)).scalars().all())


async def transition_status(
    db: AsyncSession, order_id: int, courier: User, target: OrderStatus
) -> Order:
    order = await _get_courier_order(db, order_id, courier)
    expected = _ALLOWED_TRANSITIONS.get(order.status)
    if expected != target:
        raise ConflictError(
            f"Statusni '{order.status.value}' dan '{target.value}' ga o'tkazib bo'lmaydi."
        )

    now = datetime.utcnow()
    order.status = target
    if target == OrderStatus.PICKED_UP:
        order.picked_up_at = now
        event_type = OrderEventType.PICKED_UP
        message = "Yuk olindi"
    elif target == OrderStatus.IN_PROGRESS:
        event_type = OrderEventType.IN_PROGRESS
        message = "Yo'lga chiqildi"
    elif target == OrderStatus.DELIVERED:
        order.delivered_at = now
        event_type = OrderEventType.DELIVERED
        message = "Yetkazildi"
    elif target == OrderStatus.COMPLETED:
        order.completed_at = now
        event_type = OrderEventType.COMPLETED
        message = "Yakunlandi"

        profile = await _get_courier_profile(db, courier.id)
        profile.total_deliveries += 1
        profile.total_distance_km = (profile.total_distance_km or Decimal("0")) + (
            order.distance_km or Decimal("0")
        )
        profile.total_earnings = (profile.total_earnings or Decimal("0")) + (
            order.total_price or Decimal("0")
        )
        profile.availability = CourierAvailability.ONLINE

        db.add(
            Notification(
                user_id=order.customer_id,
                type=NotificationType.ORDER_STATUS,
                title=f"Buyurtma #{order.code} yakunlandi",
                body="Yetkazib berish muvaffaqiyatli yakunlandi.",
                payload={"order_id": order.id},
            )
        )
    else:
        raise ConflictError("Noto'g'ri tranzisiya.")

    db.add(
        OrderEvent(
            order_id=order.id,
            actor_id=courier.id,
            type=event_type,
            message=message,
        )
    )
    db.add(
        Notification(
            user_id=order.customer_id,
            type=NotificationType.ORDER_STATUS,
            title=f"Buyurtma holati: {target.value}",
            body=f"#{order.code} — {message}",
            payload={"order_id": order.id, "status": target.value},
        )
    )

    await db.commit()
    await db.refresh(order)

    event_payload = {
        "type": "order.status",
        "order_id": order.id,
        "code": order.code,
        "status": target.value,
        "message": message,
    }
    await ws_manager.send_to_user(order.customer_id, event_payload)
    await ws_manager.send_to_user(courier.id, event_payload)
    await ws_manager.broadcast_role("dispatcher", event_payload)
    await push_service.send_to_user(
        db,
        order.customer_id,
        {
            "title": f"#{order.code} — {message}",
            "body": "Buyurtma holati yangilandi.",
            "url": f"/customer/orders/{order.id}",
        },
    )
    return order


async def update_location(
    db: AsyncSession, courier: User, ping: CourierLocationPing
) -> CourierProfile:
    profile = await _get_courier_profile(db, courier.id)
    if profile.status != CourierStatus.APPROVED:
        raise ForbiddenError("Profil tasdiqlanmagan.")

    now = datetime.utcnow()
    profile.current_latitude = Decimal(str(ping.latitude))
    profile.current_longitude = Decimal(str(ping.longitude))
    profile.last_location_at = now
    if profile.availability == CourierAvailability.OFFLINE:
        profile.availability = CourierAvailability.ONLINE

    db.add(
        CourierLocationLog(
            courier_id=courier.id,
            order_id=ping.order_id,
            latitude=ping.latitude,
            longitude=ping.longitude,
            speed_kmh=ping.speed_kmh,
            heading=ping.heading,
            accuracy_m=ping.accuracy_m,
            recorded_at=now,
        )
    )

    await db.commit()
    await db.refresh(profile)

    location_event = {
        "type": "courier.location",
        "courier_id": courier.id,
        "lat": ping.latitude,
        "lng": ping.longitude,
        "speed_kmh": ping.speed_kmh,
        "heading": ping.heading,
        "order_id": ping.order_id,
    }
    await ws_manager.broadcast_role("dispatcher", location_event)
    await ws_manager.broadcast_role("admin", location_event)
    if ping.order_id is not None:
        order = (
            await db.execute(select(Order).where(Order.id == ping.order_id))
        ).scalar_one_or_none()
        if order is not None and order.customer_id:
            await ws_manager.send_to_user(order.customer_id, location_event)

    return profile


async def my_stats(db: AsyncSession, courier: User) -> dict:
    profile = await _get_courier_profile(db, courier.id)

    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    today_count = (
        await db.execute(
            select(func.count())
            .select_from(Order)
            .where(
                Order.courier_id == courier.id,
                Order.status == OrderStatus.COMPLETED,
                Order.completed_at >= today_start,
            )
        )
    ).scalar_one()
    today_earnings = (
        await db.execute(
            select(func.coalesce(func.sum(Order.total_price), 0))
            .where(
                Order.courier_id == courier.id,
                Order.status == OrderStatus.COMPLETED,
                Order.completed_at >= today_start,
            )
        )
    ).scalar_one()

    return {
        "today_deliveries": int(today_count),
        "today_earnings": float(today_earnings or 0),
        "total_deliveries": int(profile.total_deliveries),
        "total_distance_km": float(profile.total_distance_km or 0),
        "total_earnings": float(profile.total_earnings or 0),
        "rating": float(profile.rating or 5),
        "availability": profile.availability.value,
    }
