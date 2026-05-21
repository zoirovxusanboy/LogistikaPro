from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel


class CourierStatRow(BaseModel):
    courier_id: int
    courier_name: str
    email: str
    phone_number: Optional[str] = None
    total_orders: int
    completed_orders: int
    total_distance_km: Decimal
    total_earnings: Decimal
    rating: Decimal
    last_active_at: Optional[datetime] = None


class GlobalStats(BaseModel):
    total_users: int
    total_customers: int
    total_couriers: int
    total_dispatchers: int
    total_admins: int

    total_orders: int
    pending_orders: int
    in_progress_orders: int
    completed_orders: int
    cancelled_orders: int

    total_revenue: Decimal
    total_distance_km: Decimal


class StatsResponse(BaseModel):
    summary: GlobalStats
    couriers: list[CourierStatRow]
