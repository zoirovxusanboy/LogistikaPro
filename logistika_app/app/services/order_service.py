import secrets
from datetime import datetime
from decimal import Decimal
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.exceptions import ConflictError, ForbiddenError, NotFoundError, ValidationError
from app.models.enums import OrderEventType, OrderStatus, UserRole, VerificationPurpose
from app.models.order import Order, OrderEvent
from app.models.user import User
from app.schemas.order import (
    CustomerOrderUpdateConfirm,
    OrderCreateRequest,
    OrderUpdateByCourierEscalation,
    RouteEstimateRequest,
    RouteEstimateResponse,
)
from app.services import email_service, pricing_service, routing_service, verification_service


def _generate_order_code() -> str:
    a = secrets.randbelow(900) + 100
    b = secrets.randbelow(900) + 100
    return f"{a}-{b}"


async def estimate_route(payload: RouteEstimateRequest) -> RouteEstimateResponse:
    route = await routing_service.get_route(
        payload.pickup.latitude,
        payload.pickup.longitude,
        payload.dropoff.latitude,
        payload.dropoff.longitude,
    )
    price = pricing_service.calculate_price(route.distance_km, payload.weight_kg)
    return RouteEstimateResponse(
        distance_km=round(route.distance_km, 2),
        duration_min=route.duration_min,
        total_price=price,
        geometry=route.geometry,
    )


async def _add_event(
    db: AsyncSession,
    order: Order,
    type_: OrderEventType,
    actor_id: Optional[int] = None,
    message: Optional[str] = None,
    payload: Optional[dict] = None,
) -> OrderEvent:
    event = OrderEvent(
        order_id=order.id,
        actor_id=actor_id,
        type=type_,
        message=message,
        payload=payload,
    )
    db.add(event)
    return event


async def create_order(
    db: AsyncSession, customer: User, data: OrderCreateRequest
) -> Order:
    route = await routing_service.get_route(
        data.pickup.latitude,
        data.pickup.longitude,
        data.dropoff.latitude,
        data.dropoff.longitude,
    )
    price = pricing_service.calculate_price(route.distance_km, data.weight_kg)

    order = Order(
        code=_generate_order_code(),
        title=data.title,
        description=data.description,
        weight_kg=Decimal(str(data.weight_kg)),
        customer_id=customer.id,
        pickup_address=data.pickup_address,
        pickup_lat=Decimal(str(data.pickup.latitude)),
        pickup_lng=Decimal(str(data.pickup.longitude)),
        dropoff_address=data.dropoff_address,
        dropoff_lat=Decimal(str(data.dropoff.latitude)),
        dropoff_lng=Decimal(str(data.dropoff.longitude)),
        receiver_name=data.receiver_name,
        receiver_phone=data.receiver_phone,
        distance_km=Decimal(str(round(route.distance_km, 2))),
        duration_min=route.duration_min,
        total_price=Decimal(str(price)),
        route_geometry=route.geometry,
        status=OrderStatus.PENDING,
    )
    db.add(order)
    await db.flush()

    await _add_event(
        db,
        order,
        OrderEventType.CREATED,
        actor_id=customer.id,
        message="Buyurtma yaratildi",
        payload={"distance_km": float(order.distance_km), "price": float(order.total_price)},
    )
    await db.commit()
    await db.refresh(order)
    return order


async def get_order_for_user(db: AsyncSession, order_id: int, user: User) -> Order:
    result = await db.execute(
        select(Order)
        .options(selectinload(Order.events))
        .where(Order.id == order_id)
    )
    order = result.scalar_one_or_none()
    if order is None:
        raise NotFoundError("Buyurtma topilmadi.")

    if user.role in {UserRole.ADMIN, UserRole.DISPATCHER}:
        return order
    if user.role == UserRole.CUSTOMER and order.customer_id == user.id:
        return order
    if user.role == UserRole.COURIER and order.courier_id == user.id:
        return order
    raise ForbiddenError("Bu buyurtmani ko'rishga ruxsat yo'q.")


async def list_customer_orders(
    db: AsyncSession, customer: User, status: Optional[OrderStatus] = None
) -> list[Order]:
    stmt = (
        select(Order)
        .where(Order.customer_id == customer.id)
        .order_by(Order.created_at.desc())
    )
    if status is not None:
        stmt = stmt.where(Order.status == status)
    result = await db.execute(stmt)
    return list(result.scalars().all())


async def cancel_order(db: AsyncSession, order_id: int, customer: User) -> Order:
    order = await get_order_for_user(db, order_id, customer)
    if order.customer_id != customer.id:
        raise ForbiddenError("Buyurtmani faqat egasi bekor qila oladi.")
    if order.status not in {OrderStatus.PENDING, OrderStatus.ASSIGNED}:
        raise ConflictError("Bu holatda buyurtmani bekor qilish mumkin emas.")

    order.status = OrderStatus.CANCELLED
    order.cancelled_at = datetime.utcnow()
    await _add_event(
        db, order, OrderEventType.CANCELLED, actor_id=customer.id, message="Mijoz bekor qildi"
    )
    await db.commit()
    await db.refresh(order)
    return order


async def request_customer_data_fix(
    db: AsyncSession,
    order_id: int,
    courier: User,
    payload: OrderUpdateByCourierEscalation,
) -> Order:
    order = await get_order_for_user(db, order_id, courier)
    if order.courier_id != courier.id:
        raise ForbiddenError("Bu buyurtma sizga biriktirilmagan.")
    if order.status not in {OrderStatus.ASSIGNED, OrderStatus.PICKED_UP, OrderStatus.IN_PROGRESS}:
        raise ConflictError("Hozir bu buyurtma uchun eskalatsiya yuborib bo'lmaydi.")

    customer_result = await db.execute(select(User).where(User.id == order.customer_id))
    customer = customer_result.scalar_one()

    code = await verification_service.create_verification(
        db,
        customer.email,
        VerificationPurpose.ORDER_UPDATE,
        target_id=order.id,
    )
    await email_service.send_order_update_code(customer.email, code, ttl_minutes=10)

    suggested = {
        "address": payload.suggested_address,
        "receiver_name": payload.suggested_receiver_name,
        "receiver_phone": payload.suggested_receiver_phone,
    }
    await _add_event(
        db,
        order,
        OrderEventType.CUSTOMER_DATA_FIX_REQUESTED,
        actor_id=courier.id,
        message=payload.note,
        payload=suggested,
    )
    await db.commit()
    await db.refresh(order)
    return order


async def confirm_customer_update(
    db: AsyncSession,
    order_id: int,
    customer: User,
    data: CustomerOrderUpdateConfirm,
) -> Order:
    order = await get_order_for_user(db, order_id, customer)
    if order.customer_id != customer.id:
        raise ForbiddenError("Bu buyurtma siznikidir.")

    await verification_service.consume_verification(
        db, customer.email, data.code, VerificationPurpose.ORDER_UPDATE
    )

    changed: dict[str, object] = {}
    if data.receiver_name is not None and data.receiver_name != order.receiver_name:
        order.receiver_name = data.receiver_name
        changed["receiver_name"] = data.receiver_name
    if data.receiver_phone is not None and data.receiver_phone != order.receiver_phone:
        order.receiver_phone = data.receiver_phone
        changed["receiver_phone"] = data.receiver_phone
    if data.dropoff_address is not None and data.dropoff_address != order.dropoff_address:
        order.dropoff_address = data.dropoff_address
        changed["dropoff_address"] = data.dropoff_address

    if data.dropoff_lat is not None and data.dropoff_lng is not None:
        order.dropoff_lat = Decimal(str(data.dropoff_lat))
        order.dropoff_lng = Decimal(str(data.dropoff_lng))
        changed["dropoff_coords"] = [data.dropoff_lat, data.dropoff_lng]

        route = await routing_service.get_route(
            float(order.pickup_lat),
            float(order.pickup_lng),
            data.dropoff_lat,
            data.dropoff_lng,
        )
        order.distance_km = Decimal(str(round(route.distance_km, 2)))
        order.duration_min = route.duration_min
        order.route_geometry = route.geometry
        order.total_price = Decimal(
            str(pricing_service.calculate_price(route.distance_km, float(order.weight_kg)))
        )
        changed["recalculated"] = {
            "distance_km": float(order.distance_km),
            "total_price": float(order.total_price),
        }

    if not changed:
        raise ValidationError("O'zgartirish uchun hech narsa kiritilmadi.")

    await _add_event(
        db,
        order,
        OrderEventType.CUSTOMER_DATA_FIXED,
        actor_id=customer.id,
        message="Mijoz tasdiqlash kodi bilan ma'lumotlarni yangiladi",
        payload=changed,
    )
    await db.commit()
    await db.refresh(order)
    return order
