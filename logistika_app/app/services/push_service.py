import asyncio
import json
import logging
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.notification import PushSubscription

logger = logging.getLogger(__name__)


def _send_one_sync(subscription_info: dict, payload: dict[str, Any]) -> bool:
    if not settings.VAPID_PRIVATE_KEY:
        logger.info("[push-skip] no VAPID key | payload=%s", payload)
        return False
    try:
        from pywebpush import WebPushException, webpush
    except ImportError:
        logger.warning("pywebpush not installed; skipping push")
        return False

    try:
        webpush(
            subscription_info=subscription_info,
            data=json.dumps(payload, ensure_ascii=False),
            vapid_private_key=settings.VAPID_PRIVATE_KEY,
            vapid_claims={"sub": settings.VAPID_CONTACT_EMAIL},
        )
        return True
    except WebPushException as exc:
        logger.warning("Push xato: %s", exc)
        return False
    except Exception as exc:
        logger.exception("Unexpected push error: %s", exc)
        return False


async def send_to_user(db: AsyncSession, user_id: int, payload: dict[str, Any]) -> int:
    rows = (
        await db.execute(select(PushSubscription).where(PushSubscription.user_id == user_id))
    ).scalars().all()
    if not rows:
        return 0

    sent = 0
    for sub in rows:
        info = {
            "endpoint": sub.endpoint,
            "keys": {"p256dh": sub.p256dh, "auth": sub.auth},
        }
        ok = await asyncio.to_thread(_send_one_sync, info, payload)
        if ok:
            sent += 1
    return sent
