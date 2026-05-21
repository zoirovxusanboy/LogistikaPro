from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Literal

from app.api.v1.deps import require_admin
from app.core.exceptions import ConflictError, NotFoundError, ValidationError
from app.core.security import hash_password
from app.db.database import get_db
from app.models.enums import UserRole
from app.models.user import User
from app.schemas.admin import StatsResponse
from app.schemas.common import Message
from app.schemas.user import StaffCreateRequest, UserPublic
from app.services import stats_service

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.post("/staff", response_model=UserPublic, status_code=201)
async def create_staff(
    payload: StaffCreateRequest,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    if not payload.role_must_be_staff():
        raise ValidationError("Faqat 'admin' yoki 'dispatcher' yaratish mumkin.")

    existing = await db.execute(select(User).where(User.email == payload.email))
    if existing.scalar_one_or_none():
        raise ConflictError("Bu email allaqachon ro'yxatdan o'tgan.")

    user = User(
        email=payload.email,
        first_name=payload.first_name,
        last_name=payload.last_name,
        phone_number=payload.phone_number,
        password_hash=hash_password(payload.password),
        role=payload.role,
        is_active=True,
        is_email_verified=True,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


@router.get("/users", response_model=list[UserPublic])
async def list_users(
    role: UserRole | None = None,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    stmt = select(User).order_by(User.created_at.desc())
    if role is not None:
        stmt = stmt.where(User.role == role)
    result = await db.execute(stmt)
    return list(result.scalars().all())


@router.patch("/users/{user_id}/active", response_model=UserPublic)
async def toggle_active(
    user_id: int,
    is_active: bool = Query(...),
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_admin),
):
    user = (await db.execute(select(User).where(User.id == user_id))).scalar_one_or_none()
    if user is None:
        raise NotFoundError("Foydalanuvchi topilmadi.")
    if user.id == admin.id:
        raise ValidationError("O'zingizni faolsizlantirib bo'lmaydi.")
    user.is_active = is_active
    await db.commit()
    await db.refresh(user)
    return user


@router.delete("/users/{user_id}", response_model=Message)
async def delete_user(
    user_id: int,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_admin),
):
    user = (await db.execute(select(User).where(User.id == user_id))).scalar_one_or_none()
    if user is None:
        raise NotFoundError("Foydalanuvchi topilmadi.")
    if user.id == admin.id:
        raise ValidationError("O'zingizni o'chira olmaysiz.")
    await db.delete(user)
    await db.commit()
    return Message(message="O'chirildi.")


@router.get("/stats", response_model=StatsResponse)
async def get_stats(
    period: Literal["today", "week", "month", "all"] = Query(default="all"),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    return await stats_service.get_stats(db, period)
