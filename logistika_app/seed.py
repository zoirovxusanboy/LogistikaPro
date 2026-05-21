"""Test foydalanuvchilarni bazaga qo'shadi (parol = admin1).

Ishlatish:
    .venv/bin/python seed.py
"""
import asyncio
from datetime import datetime
from decimal import Decimal

from sqlalchemy import select

from app.core.security import hash_password
from app.db.database import AsyncSessionLocal, Base, engine
from app.models import User, CourierProfile  # noqa: F401  (metadata uchun)
from app.models.enums import CourierAvailability, CourierStatus, UserRole

PASSWORD = "admin1"

USERS = [
    {
        "email": "admin@logistika.uz",
        "first_name": "Admin",
        "last_name": "Logistika",
        "phone_number": "+998900000001",
        "role": UserRole.ADMIN,
    },
    {
        "email": "dispetcher@logistika.uz",
        "first_name": "Dilshod",
        "last_name": "Dispetcher",
        "phone_number": "+998900000002",
        "role": UserRole.DISPATCHER,
    },
    {
        "email": "curyer@logistika.uz",
        "first_name": "Komron",
        "last_name": "Kuryer",
        "phone_number": "+998900000003",
        "role": UserRole.COURIER,
    },
    {
        "email": "mijoz@logistika.uz",
        "first_name": "Madina",
        "last_name": "Mijoz",
        "phone_number": "+998900000004",
        "role": UserRole.CUSTOMER,
    },
]


async def main() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    pwd_hash = hash_password(PASSWORD)

    async with AsyncSessionLocal() as db:
        for spec in USERS:
            existing = await db.execute(select(User).where(User.email == spec["email"]))
            user = existing.scalar_one_or_none()
            if user:
                user.password_hash = pwd_hash
                user.is_active = True
                user.is_email_verified = True
                action = "yangilandi"
            else:
                user = User(
                    email=spec["email"],
                    first_name=spec["first_name"],
                    last_name=spec["last_name"],
                    phone_number=spec["phone_number"],
                    password_hash=pwd_hash,
                    role=spec["role"],
                    is_active=True,
                    is_email_verified=True,
                )
                db.add(user)
                await db.flush()
                action = "qo'shildi"

            if user.role == UserRole.COURIER:
                prof_res = await db.execute(
                    select(CourierProfile).where(CourierProfile.user_id == user.id)
                )
                prof = prof_res.scalar_one_or_none()
                if prof is None:
                    prof = CourierProfile(
                        user_id=user.id,
                        licence_number="AA1234567",
                        licence_photo_url="/uploads/seed-license.jpg",
                        vehicle_type="Mashina",
                        vehicle_plate="01A123BC",
                        vehicle_capacity_kg=Decimal("500.00"),
                    )
                    db.add(prof)
                prof.status = CourierStatus.APPROVED
                prof.availability = CourierAvailability.ONLINE
                prof.activated_at = datetime.utcnow()
                prof.current_latitude = Decimal("41.3111")
                prof.current_longitude = Decimal("69.2797")
                prof.last_location_at = datetime.utcnow()

            print(f"  [{user.role.value:10s}] {user.email} → {action}")

        await db.commit()

    print(f"\nTayyor. Parol: {PASSWORD}")
    print("Foydalanuvchilar:")
    for spec in USERS:
        print(f"  {spec['role'].value:10s} {spec['email']}")


if __name__ == "__main__":
    asyncio.run(main())
