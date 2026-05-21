from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import EmailStr, Field

from app.models.enums import CourierAvailability, CourierStatus, UserRole
from app.schemas.common import ORMModel


class UserPublic(ORMModel):
    id: int
    email: EmailStr
    first_name: str
    last_name: Optional[str] = None
    phone_number: Optional[str] = None
    role: UserRole
    is_active: bool
    is_email_verified: bool
    avatar_url: Optional[str] = None
    created_at: datetime


class CourierProfilePublic(ORMModel):
    id: int
    user_id: int
    licence_number: Optional[str] = None
    licence_photo_url: Optional[str] = None
    vehicle_type: Optional[str] = None
    vehicle_plate: Optional[str] = None
    vehicle_capacity_kg: Optional[Decimal] = None
    status: CourierStatus
    availability: CourierAvailability
    current_latitude: Optional[Decimal] = None
    current_longitude: Optional[Decimal] = None
    last_location_at: Optional[datetime] = None
    rating: Decimal
    total_deliveries: int
    total_distance_km: Decimal
    total_earnings: Decimal


class CourierWithProfile(UserPublic):
    courier_profile: Optional[CourierProfilePublic] = None


class UserUpdateSelf(ORMModel):
    first_name: Optional[str] = Field(default=None, min_length=1, max_length=50)
    last_name: Optional[str] = Field(default=None, max_length=50)
    phone_number: Optional[str] = Field(default=None, max_length=20)
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class StaffCreateRequest(ORMModel):
    email: EmailStr
    first_name: str = Field(min_length=1, max_length=50)
    last_name: Optional[str] = None
    phone_number: Optional[str] = None
    password: str = Field(min_length=6, max_length=128)
    role: UserRole

    def role_must_be_staff(self) -> bool:
        return self.role in {UserRole.ADMIN, UserRole.DISPATCHER}
