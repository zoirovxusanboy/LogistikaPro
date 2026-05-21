from datetime import datetime, timedelta
from decimal import Decimal
from typing import Optional

from sqlalchemy import case, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.enums import OrderStatus, UserRole
from app.models.order import Order
from app.models.user import CourierProfile, User
from app.schemas.admin import CourierStatRow, GlobalStats, StatsResponse


def _range_for(period: str) -> Optional[datetime]:
    now = datetime.utcnow()
    if period == "today":
        return now.replace(hour=0, minute=0, second=0, microsecond=0)
    if period == "week":
        return now - timedelta(days=7)
    if period == "month":
        return now - timedelta(days=30)
    return None


async def _global_summary(
    db: AsyncSession, since: Optional[datetime]
) -> GlobalStats:
    role_counts = dict(
        (row.role, row.count)
        for row in (
            await db.execute(
                select(User.role.label("role"), func.count().label("count")).group_by(User.role)
            )
        ).all()
    )

    order_filter = (Order.created_at >= since,) if since else ()
    rows = (
        await db.execute(
            select(Order.status, func.count(), func.coalesce(func.sum(Order.total_price), 0))
            .where(*order_filter)
            .group_by(Order.status)
        )
    ).all()
    by_status = {status: (count, total) for status, count, total in rows}

    total_orders = sum(c for c, _ in by_status.values())
    revenue = sum(
        (t for s, (_, t) in by_status.items() if s == OrderStatus.COMPLETED),
        Decimal("0"),
    )

    distance = (
        await db.execute(
            select(func.coalesce(func.sum(Order.distance_km), 0))
            .where(Order.status == OrderStatus.COMPLETED, *order_filter)
        )
    ).scalar_one()

    return GlobalStats(
        total_users=sum(role_counts.values()),
        total_customers=role_counts.get(UserRole.CUSTOMER, 0),
        total_couriers=role_counts.get(UserRole.COURIER, 0),
        total_dispatchers=role_counts.get(UserRole.DISPATCHER, 0),
        total_admins=role_counts.get(UserRole.ADMIN, 0),
        total_orders=total_orders,
        pending_orders=by_status.get(OrderStatus.PENDING, (0, 0))[0],
        in_progress_orders=(
            by_status.get(OrderStatus.ASSIGNED, (0, 0))[0]
            + by_status.get(OrderStatus.PICKED_UP, (0, 0))[0]
            + by_status.get(OrderStatus.IN_PROGRESS, (0, 0))[0]
        ),
        completed_orders=by_status.get(OrderStatus.COMPLETED, (0, 0))[0],
        cancelled_orders=by_status.get(OrderStatus.CANCELLED, (0, 0))[0],
        total_revenue=Decimal(revenue or 0),
        total_distance_km=Decimal(distance or 0),
    )


async def _courier_breakdown(
    db: AsyncSession, since: Optional[datetime]
) -> list[CourierStatRow]:
    completed_case = case((Order.status == OrderStatus.COMPLETED, 1), else_=0)
    revenue_case = case(
        (Order.status == OrderStatus.COMPLETED, Order.total_price), else_=0
    )
    distance_case = case(
        (Order.status == OrderStatus.COMPLETED, Order.distance_km), else_=0
    )

    order_filter = (Order.created_at >= since,) if since else ()

    stmt = (
        select(
            User.id.label("courier_id"),
            User.first_name,
            User.last_name,
            User.email,
            User.phone_number,
            CourierProfile.rating,
            CourierProfile.last_location_at,
            func.count(Order.id).label("total_orders"),
            func.coalesce(func.sum(completed_case), 0).label("completed"),
            func.coalesce(func.sum(distance_case), 0).label("distance"),
            func.coalesce(func.sum(revenue_case), 0).label("revenue"),
        )
        .select_from(User)
        .join(CourierProfile, CourierProfile.user_id == User.id)
        .outerjoin(
            Order,
            (Order.courier_id == User.id)
            & ((Order.created_at >= since) if since else (Order.id == Order.id)),
        )
        .where(User.role == UserRole.COURIER)
        .group_by(
            User.id,
            User.first_name,
            User.last_name,
            User.email,
            User.phone_number,
            CourierProfile.rating,
            CourierProfile.last_location_at,
        )
        .order_by(func.coalesce(func.sum(revenue_case), 0).desc())
    )

    rows = (await db.execute(stmt)).all()
    return [
        CourierStatRow(
            courier_id=r.courier_id,
            courier_name=f"{r.first_name} {r.last_name or ''}".strip(),
            email=r.email,
            phone_number=r.phone_number,
            total_orders=int(r.total_orders or 0),
            completed_orders=int(r.completed or 0),
            total_distance_km=Decimal(r.distance or 0),
            total_earnings=Decimal(r.revenue or 0),
            rating=Decimal(r.rating or 5),
            last_active_at=r.last_location_at,
        )
        for r in rows
    ]


async def get_stats(db: AsyncSession, period: str = "all") -> StatsResponse:
    since = _range_for(period)
    summary = await _global_summary(db, since)
    couriers = await _courier_breakdown(db, since)
    return StatsResponse(summary=summary, couriers=couriers)
