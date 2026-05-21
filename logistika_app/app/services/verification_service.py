import hashlib
import secrets
from datetime import datetime, timedelta
from typing import Optional

from sqlalchemy import and_, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.exceptions import ValidationError
from app.models.enums import VerificationPurpose
from app.models.verification import EmailVerification


def _hash_code(code: str) -> str:
    return hashlib.sha256(f"{settings.SECRET_KEY}:{code}".encode("utf-8")).hexdigest()


def generate_code() -> str:
    length = settings.EMAIL_CODE_LENGTH
    n = secrets.randbelow(10**length)
    return str(n).zfill(length)


async def create_verification(
    db: AsyncSession,
    email: str,
    purpose: VerificationPurpose,
    target_id: Optional[int] = None,
) -> str:
    await db.execute(
        update(EmailVerification)
        .where(
            and_(
                EmailVerification.email == email,
                EmailVerification.purpose == purpose,
                EmailVerification.consumed_at.is_(None),
            )
        )
        .values(consumed_at=datetime.utcnow())
    )

    code = generate_code()
    record = EmailVerification(
        email=email,
        code_hash=_hash_code(code),
        purpose=purpose,
        target_id=target_id,
        expires_at=datetime.utcnow() + timedelta(minutes=settings.EMAIL_CODE_EXPIRE_MINUTES),
    )
    db.add(record)
    await db.commit()
    return code


async def consume_verification(
    db: AsyncSession,
    email: str,
    code: str,
    purpose: VerificationPurpose,
) -> EmailVerification:
    result = await db.execute(
        select(EmailVerification)
        .where(
            and_(
                EmailVerification.email == email,
                EmailVerification.purpose == purpose,
                EmailVerification.consumed_at.is_(None),
            )
        )
        .order_by(EmailVerification.created_at.desc())
        .limit(1)
    )
    record = result.scalar_one_or_none()
    if record is None:
        raise ValidationError("Tasdiqlash kodi topilmadi. Yangi kod oling.")

    if record.expires_at < datetime.utcnow():
        raise ValidationError("Tasdiqlash kodining muddati o'tgan. Yangi kod oling.")

    if record.attempts >= settings.EMAIL_CODE_MAX_ATTEMPTS:
        raise ValidationError("Urinishlar soni tugagan. Yangi kod oling.")

    if record.code_hash != _hash_code(code):
        record.attempts += 1
        await db.commit()
        raise ValidationError("Kod xato. Iltimos, qayta urinib ko'ring.")

    record.consumed_at = datetime.utcnow()
    await db.commit()
    await db.refresh(record)
    return record
