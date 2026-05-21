from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictError, ForbiddenError, UnauthorizedError, ValidationError
from app.core.security import create_access_token, hash_password, verify_password
from app.models.enums import CourierStatus, UserRole, VerificationPurpose
from app.models.user import CourierProfile, User
from app.schemas.auth import (
    CourierRegisterRequest,
    CustomerRegisterRequest,
    LoginRequest,
    TokenResponse,
)
from app.services import email_service, verification_service


async def _find_reusable_or_block(
    db: AsyncSession, email: str, phone: str | None
) -> User | None:
    """
    Email/telefon konfliktini tekshirib qaytaradi:
    - Boshqa user telefoni mos kelsa → 409 telefon
    - Email mos kelgan user TASDIQLANGAN bo'lsa → 409 email
    - Email mos kelgan user TASDIQLANMAGAN bo'lsa → uni qaytarish (qayta yozish uchun)
    - Hech kim yo'q bo'lsa → None
    """
    if phone:
        phone_q = await db.execute(
            select(User).where(User.phone_number == phone, User.email != email)
        )
        if phone_q.scalars().first():
            raise ConflictError("Bu telefon raqami allaqachon ro'yxatdan o'tgan.")

    email_q = await db.execute(select(User).where(User.email == email))
    existing = email_q.scalar_one_or_none()
    if existing is None:
        return None
    if existing.is_email_verified:
        raise ConflictError("Bu email allaqachon ro'yxatdan o'tgan.")
    return existing


async def register_customer(db: AsyncSession, data: CustomerRegisterRequest) -> User:
    existing = await _find_reusable_or_block(db, data.email, data.phone_number)

    if existing is not None:
        # Tasdiqlanmagan eski yozuvni qayta yozamiz va eski courier profili bo'lsa o'chiramiz
        prof_q = await db.execute(
            select(CourierProfile).where(CourierProfile.user_id == existing.id)
        )
        old_profile = prof_q.scalar_one_or_none()
        if old_profile is not None:
            await db.delete(old_profile)
            await db.flush()
        existing.first_name = data.first_name
        existing.last_name = data.last_name
        existing.phone_number = data.phone_number
        existing.password_hash = hash_password(data.password)
        existing.role = UserRole.CUSTOMER
        existing.is_active = False
        existing.is_email_verified = False
        await db.commit()
        await db.refresh(existing)
        user = existing
    else:
        user = User(
            email=data.email,
            first_name=data.first_name,
            last_name=data.last_name,
            phone_number=data.phone_number,
            password_hash=hash_password(data.password),
            role=UserRole.CUSTOMER,
            is_active=False,
            is_email_verified=False,
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)

    code = await verification_service.create_verification(
        db, data.email, VerificationPurpose.EMAIL_SIGNUP, target_id=user.id
    )
    await email_service.send_verification_email(data.email, code, ttl_minutes=10)
    return user


async def register_courier(db: AsyncSession, data: CourierRegisterRequest) -> User:
    existing = await _find_reusable_or_block(db, data.email, data.phone_number)

    if existing is not None:
        prof_q = await db.execute(
            select(CourierProfile).where(CourierProfile.user_id == existing.id)
        )
        old_profile = prof_q.scalar_one_or_none()
        if old_profile is not None:
            await db.delete(old_profile)
            await db.flush()
        existing.first_name = data.first_name
        existing.last_name = data.last_name
        existing.phone_number = data.phone_number
        existing.password_hash = hash_password(data.password)
        existing.role = UserRole.COURIER
        existing.is_active = False
        existing.is_email_verified = False
        await db.flush()
        user = existing
    else:
        user = User(
            email=data.email,
            first_name=data.first_name,
            last_name=data.last_name,
            phone_number=data.phone_number,
            password_hash=hash_password(data.password),
            role=UserRole.COURIER,
            is_active=False,
            is_email_verified=False,
        )
        db.add(user)
        await db.flush()

    profile = CourierProfile(
        user_id=user.id,
        licence_number=data.licence_number,
        licence_photo_url=data.licence_photo_url,
        vehicle_type=data.vehicle_type,
        vehicle_plate=data.vehicle_plate,
        vehicle_capacity_kg=data.vehicle_capacity_kg,
        status=CourierStatus.PENDING_REVIEW,
    )
    db.add(profile)
    await db.commit()
    await db.refresh(user)

    code = await verification_service.create_verification(
        db, data.email, VerificationPurpose.EMAIL_SIGNUP, target_id=user.id
    )
    await email_service.send_verification_email(data.email, code, ttl_minutes=10)
    return user


async def verify_signup(db: AsyncSession, email: str, code: str) -> User:
    await verification_service.consume_verification(
        db, email, code, VerificationPurpose.EMAIL_SIGNUP
    )

    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()
    if user is None:
        raise ValidationError("Foydalanuvchi topilmadi.")

    user.is_email_verified = True
    if user.role == UserRole.CUSTOMER:
        user.is_active = True

    await db.commit()
    await db.refresh(user)

    role_label = "kuryer" if user.role == UserRole.COURIER else "mijoz"
    await email_service.send_welcome_email(user.email, user.first_name, role_label)

    return user


async def resend_signup_code(db: AsyncSession, email: str) -> None:
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()
    if user is None:
        raise ValidationError("Bu email bo'yicha foydalanuvchi topilmadi.")
    if user.is_email_verified:
        raise ValidationError("Email allaqachon tasdiqlangan.")

    code = await verification_service.create_verification(
        db, email, VerificationPurpose.EMAIL_SIGNUP, target_id=user.id
    )
    await email_service.send_verification_email(email, code, ttl_minutes=10)


async def request_password_reset(db: AsyncSession, email: str) -> None:
    """
    Parolni tiklash kodini yuboradi. Email mavjudligini foydalanuvchiga oshkor qilmaydi —
    privacy uchun har doim muvaffaqiyatli javob qaytarilishi kerak.
    """
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()
    if user is None or not user.is_email_verified:
        return

    code = await verification_service.create_verification(
        db, email, VerificationPurpose.PASSWORD_RESET, target_id=user.id
    )
    await email_service.send_password_reset_email(email, code, ttl_minutes=10)


async def change_password(
    db: AsyncSession, user: User, current_password: str, new_password: str
) -> None:
    if not verify_password(current_password, user.password_hash):
        raise UnauthorizedError("Joriy parol noto'g'ri.")
    user.password_hash = hash_password(new_password)
    await db.commit()


async def reset_password(
    db: AsyncSession, email: str, code: str, new_password: str
) -> None:
    await verification_service.consume_verification(
        db, email, code, VerificationPurpose.PASSWORD_RESET
    )

    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()
    if user is None:
        raise ValidationError("Foydalanuvchi topilmadi.")

    user.password_hash = hash_password(new_password)
    await db.commit()


async def login(db: AsyncSession, data: LoginRequest) -> TokenResponse:
    result = await db.execute(select(User).where(User.email == data.email))
    user = result.scalar_one_or_none()
    if not user or not verify_password(data.password, user.password_hash):
        raise UnauthorizedError("Email yoki parol xato.")

    if not user.is_email_verified:
        raise ForbiddenError("Email tasdiqlanmagan. Iltimos, kodni kiritib tasdiqlang.")

    if user.role == UserRole.COURIER:
        result = await db.execute(
            select(CourierProfile).where(CourierProfile.user_id == user.id)
        )
        profile = result.scalar_one_or_none()
        if profile is None or profile.status != CourierStatus.APPROVED:
            raise ForbiddenError(
                "Kuryer profilingiz hali tasdiqlanmagan. Dispetcher tez orada siz bilan bog'lanadi."
            )

    if not user.is_active:
        raise ForbiddenError("Hisobingiz faol emas. Administrator bilan bog'laning.")

    token = create_access_token(user.id, extra_claims={"role": user.role.value})
    return TokenResponse(
        access_token=token,
        role=user.role,
        user_id=user.id,
        is_email_verified=user.is_email_verified,
    )
