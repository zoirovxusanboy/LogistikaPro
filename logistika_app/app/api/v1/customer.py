from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.deps import require_customer
from app.db.database import get_db
from app.models.enums import OrderStatus
from app.models.user import User
from app.schemas.order import (
    CustomerOrderUpdateConfirm,
    OrderCreateRequest,
    OrderDetail,
    OrderPublic,
    RouteEstimateRequest,
    RouteEstimateResponse,
)
from app.services import order_service

router = APIRouter(prefix="/customer", tags=["Customer"])


@router.post("/route-estimate", response_model=RouteEstimateResponse)
async def route_estimate(payload: RouteEstimateRequest):
    return await order_service.estimate_route(payload)


@router.post("/orders", response_model=OrderPublic, status_code=201)
async def create_order(
    payload: OrderCreateRequest,
    db: AsyncSession = Depends(get_db),
    customer: User = Depends(require_customer),
):
    return await order_service.create_order(db, customer, payload)


@router.get("/orders", response_model=list[OrderPublic])
async def list_my_orders(
    status: OrderStatus | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
    customer: User = Depends(require_customer),
):
    return await order_service.list_customer_orders(db, customer, status)


@router.get("/orders/{order_id}", response_model=OrderDetail)
async def get_my_order(
    order_id: int,
    db: AsyncSession = Depends(get_db),
    customer: User = Depends(require_customer),
):
    return await order_service.get_order_for_user(db, order_id, customer)


@router.post("/orders/{order_id}/cancel", response_model=OrderPublic)
async def cancel_my_order(
    order_id: int,
    db: AsyncSession = Depends(get_db),
    customer: User = Depends(require_customer),
):
    return await order_service.cancel_order(db, order_id, customer)


@router.post("/orders/{order_id}/confirm-update", response_model=OrderDetail)
async def confirm_update(
    order_id: int,
    payload: CustomerOrderUpdateConfirm,
    db: AsyncSession = Depends(get_db),
    customer: User = Depends(require_customer),
):
    return await order_service.confirm_customer_update(db, order_id, customer, payload)
