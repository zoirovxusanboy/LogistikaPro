from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.deps import require_courier
from app.db.database import get_db
from app.models.enums import OrderStatus
from app.models.user import User
from app.schemas.common import Message
from app.schemas.courier import CourierAvailabilityRequest, CourierLocationPing
from app.schemas.order import OrderDetail, OrderPublic, OrderUpdateByCourierEscalation
from app.schemas.user import CourierProfilePublic
from app.services import courier_service, courier_workflow, order_service

router = APIRouter(prefix="/courier", tags=["Courier"])


@router.post("/availability", response_model=CourierProfilePublic)
async def set_availability(
    payload: CourierAvailabilityRequest,
    db: AsyncSession = Depends(get_db),
    courier: User = Depends(require_courier),
):
    return await courier_service.update_availability(db, courier, payload.online)


@router.post("/location", response_model=CourierProfilePublic)
async def report_location(
    payload: CourierLocationPing,
    db: AsyncSession = Depends(get_db),
    courier: User = Depends(require_courier),
):
    return await courier_workflow.update_location(db, courier, payload)


@router.get("/orders", response_model=list[OrderPublic])
async def list_active(
    db: AsyncSession = Depends(get_db),
    courier: User = Depends(require_courier),
):
    return await courier_workflow.list_active_orders(db, courier)


@router.get("/orders/history", response_model=list[OrderPublic])
async def list_history(
    db: AsyncSession = Depends(get_db),
    courier: User = Depends(require_courier),
):
    return await courier_workflow.list_history(db, courier)


@router.get("/orders/{order_id}", response_model=OrderDetail)
async def get_order(
    order_id: int,
    db: AsyncSession = Depends(get_db),
    courier: User = Depends(require_courier),
):
    return await order_service.get_order_for_user(db, order_id, courier)


@router.post("/orders/{order_id}/pickup", response_model=OrderPublic)
async def mark_pickup(
    order_id: int,
    db: AsyncSession = Depends(get_db),
    courier: User = Depends(require_courier),
):
    return await courier_workflow.transition_status(
        db, order_id, courier, OrderStatus.PICKED_UP
    )


@router.post("/orders/{order_id}/start", response_model=OrderPublic)
async def mark_in_progress(
    order_id: int,
    db: AsyncSession = Depends(get_db),
    courier: User = Depends(require_courier),
):
    return await courier_workflow.transition_status(
        db, order_id, courier, OrderStatus.IN_PROGRESS
    )


@router.post("/orders/{order_id}/deliver", response_model=OrderPublic)
async def mark_delivered(
    order_id: int,
    db: AsyncSession = Depends(get_db),
    courier: User = Depends(require_courier),
):
    return await courier_workflow.transition_status(
        db, order_id, courier, OrderStatus.DELIVERED
    )


@router.post("/orders/{order_id}/complete", response_model=OrderPublic)
async def mark_completed(
    order_id: int,
    db: AsyncSession = Depends(get_db),
    courier: User = Depends(require_courier),
):
    return await courier_workflow.transition_status(
        db, order_id, courier, OrderStatus.COMPLETED
    )


@router.post("/orders/{order_id}/escalate", response_model=Message)
async def escalate_to_dispatcher(
    order_id: int,
    payload: OrderUpdateByCourierEscalation,
    db: AsyncSession = Depends(get_db),
    courier: User = Depends(require_courier),
):
    await order_service.request_customer_data_fix(db, order_id, courier, payload)
    return Message(
        message="Eskalatsiya yuborildi. Mijozga tasdiqlash kodi emailga jo'natildi."
    )


@router.get("/me/stats")
async def my_stats(
    db: AsyncSession = Depends(get_db),
    courier: User = Depends(require_courier),
):
    return await courier_workflow.my_stats(db, courier)
