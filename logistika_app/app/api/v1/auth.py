from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.deps import get_current_user
from app.db.database import get_db
from app.models.enums import UserRole
from app.models.user import User
from app.schemas.auth import (
    ChangePasswordRequest,
    CourierRegisterRequest,
    CustomerRegisterRequest,
    EmailVerifyRequest,
    ForgotPasswordRequest,
    LoginRequest,
    RegistrationResponse,
    ResendCodeRequest,
    ResetPasswordRequest,
    TokenResponse,
)
from app.schemas.common import Message
from app.schemas.user import UserPublic, UserUpdateSelf
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post(
    "/register/customer",
    response_model=RegistrationResponse,
    status_code=status.HTTP_201_CREATED,
)
async def register_customer(
    payload: CustomerRegisterRequest, db: AsyncSession = Depends(get_db)
):
    user = await auth_service.register_customer(db, payload)
    return RegistrationResponse(
        message="Tasdiqlash kodi emailga yuborildi.",
        email=user.email,
        requires_email_verification=True,
        requires_dispatcher_approval=False,
    )


@router.post(
    "/register/courier",
    response_model=RegistrationResponse,
    status_code=status.HTTP_201_CREATED,
)
async def register_courier(
    payload: CourierRegisterRequest, db: AsyncSession = Depends(get_db)
):
    user = await auth_service.register_courier(db, payload)
    return RegistrationResponse(
        message=(
            "Tasdiqlash kodi emailga yuborildi. Emailni tasdiqlagandan so'ng "
            "dispetcher siz bilan bog'lanadi va profilingizni faollashtiradi."
        ),
        email=user.email,
        requires_email_verification=True,
        requires_dispatcher_approval=True,
    )


@router.post("/verify-email", response_model=Message)
async def verify_email(payload: EmailVerifyRequest, db: AsyncSession = Depends(get_db)):
    user = await auth_service.verify_signup(db, payload.email, payload.code)
    if user.role == UserRole.COURIER:
        return Message(
            message="Email tasdiqlandi. Endi dispetcher siz bilan bog'lanishini kuting."
        )
    return Message(message="Email tasdiqlandi. Endi tizimga kirishingiz mumkin.")


@router.post("/resend-code", response_model=Message)
async def resend_code(payload: ResendCodeRequest, db: AsyncSession = Depends(get_db)):
    await auth_service.resend_signup_code(db, payload.email)
    return Message(message="Yangi tasdiqlash kodi yuborildi.")


@router.post("/forgot-password", response_model=Message)
async def forgot_password(
    payload: ForgotPasswordRequest, db: AsyncSession = Depends(get_db)
):
    await auth_service.request_password_reset(db, payload.email)
    return Message(
        message="Agar bu email tizimda mavjud va tasdiqlangan bo'lsa, tiklash kodi yuborildi."
    )


@router.post("/reset-password", response_model=Message)
async def reset_password(
    payload: ResetPasswordRequest, db: AsyncSession = Depends(get_db)
):
    await auth_service.reset_password(
        db, payload.email, payload.code, payload.new_password
    )
    return Message(message="Parol muvaffaqiyatli o'zgartirildi. Endi tizimga kiring.")


@router.post("/login", response_model=TokenResponse)
async def login(payload: LoginRequest, db: AsyncSession = Depends(get_db)):
    return await auth_service.login(db, payload)


@router.get("/me", response_model=UserPublic)
async def me(current_user: User = Depends(get_current_user)):
    return current_user


@router.patch("/me", response_model=UserPublic)
async def update_me(
    payload: UserUpdateSelf,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    for field in ("first_name", "last_name", "phone_number", "avatar_url"):
        value = getattr(payload, field)
        if value is not None:
            setattr(current_user, field, value)
    await db.commit()
    await db.refresh(current_user)
    return current_user


@router.post("/change-password", response_model=Message)
async def change_password(
    payload: ChangePasswordRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await auth_service.change_password(
        db, current_user, payload.current_password, payload.new_password
    )
    return Message(message="Parol muvaffaqiyatli o'zgartirildi.")
