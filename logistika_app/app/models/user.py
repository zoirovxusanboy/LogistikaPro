from datetime import datetime
from decimal import Decimal
from typing import Optional

from sqlalchemy import BigInteger, Boolean, DateTime, Enum, ForeignKey, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base
from app.models.enums import CourierAvailability, CourierStatus, UserRole


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    phone_number: Mapped[Optional[str]] = mapped_column(String(20), unique=True, index=True)
    first_name: Mapped[str] = mapped_column(String(50), nullable=False)
    last_name: Mapped[Optional[str]] = mapped_column(String(50))
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(
        Enum(UserRole, values_callable=lambda e: [m.value for m in e], name="user_role"),
        default=UserRole.CUSTOMER,
        nullable=False,
        index=True,
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_email_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    avatar_url: Mapped[Optional[str]] = mapped_column(String(500))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )

    courier_profile: Mapped[Optional["CourierProfile"]] = relationship(
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
        foreign_keys="CourierProfile.user_id",
    )
    orders_placed: Mapped[list["Order"]] = relationship(
        "Order", foreign_keys="Order.customer_id", back_populates="customer"
    )
    orders_delivering: Mapped[list["Order"]] = relationship(
        "Order", foreign_keys="Order.courier_id", back_populates="courier"
    )

    @property
    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name or ''}".strip()


class CourierProfile(Base):
    __tablename__ = "courier_profiles"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="CASCADE"), unique=True, index=True
    )

    licence_number: Mapped[Optional[str]] = mapped_column(String(50))
    licence_photo_url: Mapped[Optional[str]] = mapped_column(String(500))
    vehicle_type: Mapped[Optional[str]] = mapped_column(String(50))
    vehicle_plate: Mapped[Optional[str]] = mapped_column(String(20))
    vehicle_capacity_kg: Mapped[Optional[Decimal]] = mapped_column(Numeric(8, 2))
    notes: Mapped[Optional[str]] = mapped_column(Text)

    status: Mapped[CourierStatus] = mapped_column(
        Enum(CourierStatus, values_callable=lambda e: [m.value for m in e], name="courier_status"),
        default=CourierStatus.PENDING_REVIEW,
        nullable=False,
        index=True,
    )
    availability: Mapped[CourierAvailability] = mapped_column(
        Enum(
            CourierAvailability,
            values_callable=lambda e: [m.value for m in e],
            name="courier_availability",
        ),
        default=CourierAvailability.OFFLINE,
        nullable=False,
        index=True,
    )

    current_latitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 7))
    current_longitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 7))
    last_location_at: Mapped[Optional[datetime]] = mapped_column(DateTime)

    rating: Mapped[Decimal] = mapped_column(Numeric(3, 2), default=Decimal("5.00"))
    total_deliveries: Mapped[int] = mapped_column(BigInteger, default=0)
    total_distance_km: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("0.00"))
    total_earnings: Mapped[Decimal] = mapped_column(Numeric(14, 2), default=Decimal("0.00"))

    activated_by_id: Mapped[Optional[int]] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="SET NULL")
    )
    activated_at: Mapped[Optional[datetime]] = mapped_column(DateTime)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )

    user: Mapped["User"] = relationship(back_populates="courier_profile", foreign_keys=[user_id])
