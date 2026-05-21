from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.deps import require_dispatcher
from app.db.database import get_db
from app.models.enums import CourierStatus, OrderStatus
from app.models.user import User
from app.schemas.courier import CourierActivationRequest
from app.schemas.order import AssignCourierRequest, OrderDetail, OrderPublic
from app.schemas.user import CourierWithProfile
from app.services import courier_service, dispatch_service, order_service

router = APIRouter(prefix="/dispatcher", tags=["Dispatcher"])


# --- Courier activation flow ---

@router.get("/couriers/pending", response_model=list[CourierWithProfile])
async def list_pending(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_dispatcher),
):
    return await courier_service.list_pending_couriers(db)


@router.post("/couriers/{courier_id}/review", response_model=CourierWithProfile)
async def review_courier(
    courier_id: int,
    payload: CourierActivationRequest,
    db: AsyncSession = Depends(get_db),
    reviewer: User = Depends(require_dispatcher),
):
    return await courier_service.review_courier(db, courier_id, reviewer, payload)


# --- Couriers overview ---

@router.get("/couriers", response_model=list[CourierWithProfile])
async def list_all_couriers(
    status: CourierStatus | None = Query(default=None),
    online_only: bool = Query(default=False),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_dispatcher),
):
    return await dispatch_service.list_couriers(db, status, online_only)


# --- Orders panel ---

@router.get("/orders/pending", response_model=list[OrderPublic])
async def list_pending_orders(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_dispatcher),
):
    return await dispatch_service.list_pending_orders(db)


@router.get("/orders", response_model=list[OrderPublic])
async def list_orders(
    status: OrderStatus | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_dispatcher),
):
    return await dispatch_service.list_orders(db, status)


@router.get("/orders/{order_id}", response_model=OrderDetail)
async def get_order(
    order_id: int,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_dispatcher),
):
    return await order_service.get_order_for_user(db, order_id, user)


@router.get("/orders/{order_id}/nearest-couriers", response_model=list[dispatch_service.NearestCourier])
async def nearest_couriers(
    order_id: int,
    limit: int = Query(default=10, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_dispatcher),
):
    return await dispatch_service.find_nearest_for_order(db, order_id, limit)


@router.post("/orders/{order_id}/assign", response_model=OrderPublic)
async def assign_courier(
    order_id: int,
    payload: AssignCourierRequest,
    db: AsyncSession = Depends(get_db),
    dispatcher: User = Depends(require_dispatcher),
):
    return await dispatch_service.assign_courier(
        db, order_id, payload.courier_id, dispatcher
    )
