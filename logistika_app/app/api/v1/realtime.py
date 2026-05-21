from fastapi import APIRouter, Depends, Query, WebSocket, WebSocketDisconnect, status
from jwt import ExpiredSignatureError, PyJWTError
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.deps import get_current_user
from app.core.config import settings
from app.core.security import decode_token
from app.db.database import get_db
from app.models.enums import NotificationType
from app.models.notification import Notification, PushSubscription
from app.models.user import User
from app.schemas.common import Message
from app.services.realtime import manager

router = APIRouter(tags=["Realtime"])


class PushSubscriptionRequest(BaseModel):
    endpoint: str
    p256dh: str
    auth: str
    user_agent: str | None = None


class VapidPublicKeyResponse(BaseModel):
    public_key: str


class NotificationItem(BaseModel):
    id: int
    type: NotificationType
    title: str
    body: str | None = None
    payload: dict | None = None
    is_read: bool
    created_at: str


@router.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    token: str = Query(...),
    db: AsyncSession = Depends(get_db),
):
    try:
        payload = decode_token(token)
        user_id = int(payload.get("sub", 0))
    except (ExpiredSignatureError, PyJWTError, ValueError, TypeError):
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    user = (await db.execute(select(User).where(User.id == user_id))).scalar_one_or_none()
    if user is None or not user.is_active:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    role = user.role.value
    await manager.connect(websocket, user.id, role)
    try:
        await websocket.send_json({"type": "hello", "user_id": user.id, "role": role})
        while True:
            msg = await websocket.receive_text()
            if msg == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        pass
    finally:
        await manager.disconnect(websocket, user.id, role)


@router.get("/push/vapid-key", response_model=VapidPublicKeyResponse)
async def get_vapid_public_key():
    return VapidPublicKeyResponse(public_key=settings.VAPID_PUBLIC_KEY)


@router.post("/push/subscribe", response_model=Message)
async def subscribe_push(
    payload: PushSubscriptionRequest,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    existing = (
        await db.execute(
            select(PushSubscription).where(PushSubscription.endpoint == payload.endpoint)
        )
    ).scalar_one_or_none()
    if existing:
        existing.user_id = user.id
        existing.p256dh = payload.p256dh
        existing.auth = payload.auth
        existing.user_agent = payload.user_agent
    else:
        db.add(
            PushSubscription(
                user_id=user.id,
                endpoint=payload.endpoint,
                p256dh=payload.p256dh,
                auth=payload.auth,
                user_agent=payload.user_agent,
            )
        )
    await db.commit()
    return Message(message="Push obuna saqlandi.")


@router.delete("/push/subscribe", response_model=Message)
async def unsubscribe_push(
    endpoint: str = Query(...),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    sub = (
        await db.execute(
            select(PushSubscription).where(
                PushSubscription.endpoint == endpoint,
                PushSubscription.user_id == user.id,
            )
        )
    ).scalar_one_or_none()
    if sub is not None:
        await db.delete(sub)
        await db.commit()
    return Message(message="Push obuna o'chirildi.")


@router.get("/notifications", response_model=list[NotificationItem])
async def list_notifications(
    unread_only: bool = Query(default=False),
    limit: int = Query(default=50, le=200),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    stmt = (
        select(Notification)
        .where(Notification.user_id == user.id)
        .order_by(Notification.created_at.desc())
        .limit(limit)
    )
    if unread_only:
        stmt = stmt.where(Notification.is_read.is_(False))
    rows = (await db.execute(stmt)).scalars().all()
    return [
        NotificationItem(
            id=n.id,
            type=n.type,
            title=n.title,
            body=n.body,
            payload=n.payload,
            is_read=n.is_read,
            created_at=n.created_at.isoformat(),
        )
        for n in rows
    ]


@router.post("/notifications/{notification_id}/read", response_model=Message)
async def mark_notification_read(
    notification_id: int,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    n = (
        await db.execute(
            select(Notification).where(
                Notification.id == notification_id,
                Notification.user_id == user.id,
            )
        )
    ).scalar_one_or_none()
    if n and not n.is_read:
        n.is_read = True
        await db.commit()
    return Message(message="OK")


@router.post("/notifications/read-all", response_model=Message)
async def mark_all_notifications_read(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    rows = (
        await db.execute(
            select(Notification).where(
                Notification.user_id == user.id,
                Notification.is_read.is_(False),
            )
        )
    ).scalars().all()
    for n in rows:
        n.is_read = True
    if rows:
        await db.commit()
    return Message(message="OK")
