from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, Field

from app.models.enums import OrderEventType, OrderStatus
from app.schemas.common import ORMModel


class GeoPoint(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


class RouteEstimateRequest(BaseModel):
    pickup: GeoPoint
    dropoff: GeoPoint
    weight_kg: float = Field(default=1.0, gt=0, le=2000)


class RouteEstimateResponse(BaseModel):
    distance_km: float
    duration_min: int
    total_price: float
    currency: str = "UZS"
    geometry: Optional[dict] = None


class OrderCreateRequest(BaseModel):
    title: str = Field(min_length=2, max_length=150)
    description: Optional[str] = Field(default=None, max_length=2000)
    weight_kg: float = Field(default=1.0, gt=0, le=2000)
    pickup_address: str = Field(min_length=2, max_length=255)
    pickup: GeoPoint
    dropoff_address: str = Field(min_length=2, max_length=255)
    dropoff: GeoPoint
    receiver_name: Optional[str] = Field(default=None, max_length=100)
    receiver_phone: Optional[str] = Field(default=None, max_length=20)


class OrderUpdateByCourierEscalation(BaseModel):
    note: str = Field(min_length=2, max_length=1000)
    suggested_address: Optional[str] = Field(default=None, max_length=255)
    suggested_receiver_name: Optional[str] = Field(default=None, max_length=100)
    suggested_receiver_phone: Optional[str] = Field(default=None, max_length=20)


class CustomerOrderUpdateConfirm(BaseModel):
    code: str = Field(min_length=4, max_length=8)
    receiver_name: Optional[str] = None
    receiver_phone: Optional[str] = None
    dropoff_address: Optional[str] = None
    dropoff_lat: Optional[float] = None
    dropoff_lng: Optional[float] = None


class OrderEventPublic(ORMModel):
    id: int
    type: OrderEventType
    message: Optional[str] = None
    payload: Optional[dict] = None
    actor_id: Optional[int] = None
    created_at: datetime


class OrderPublic(ORMModel):
    id: int
    code: str
    title: str
    description: Optional[str] = None
    weight_kg: Decimal
    status: OrderStatus

    customer_id: int
    courier_id: Optional[int] = None

    pickup_address: str
    pickup_lat: Decimal
    pickup_lng: Decimal
    dropoff_address: str
    dropoff_lat: Decimal
    dropoff_lng: Decimal

    receiver_name: Optional[str] = None
    receiver_phone: Optional[str] = None

    distance_km: Decimal
    duration_min: int
    total_price: Decimal
    route_geometry: Optional[dict] = None

    assigned_at: Optional[datetime] = None
    picked_up_at: Optional[datetime] = None
    delivered_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    cancelled_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class OrderDetail(OrderPublic):
    events: list[OrderEventPublic] = []


class AssignCourierRequest(BaseModel):
    courier_id: int
