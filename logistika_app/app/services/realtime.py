import asyncio
import json
import logging
from collections import defaultdict
from datetime import datetime
from decimal import Decimal
from typing import Any

from fastapi import WebSocket

logger = logging.getLogger(__name__)


class WebSocketManager:
    """In-process pub/sub. Single-instance MVP — replace with Redis for HA."""

    def __init__(self) -> None:
        self._user_sockets: dict[int, set[WebSocket]] = defaultdict(set)
        self._role_sockets: dict[str, set[WebSocket]] = defaultdict(set)
        self._lock = asyncio.Lock()

    async def connect(self, ws: WebSocket, user_id: int, role: str) -> None:
        await ws.accept()
        async with self._lock:
            self._user_sockets[user_id].add(ws)
            self._role_sockets[role].add(ws)

    async def disconnect(self, ws: WebSocket, user_id: int, role: str) -> None:
        async with self._lock:
            self._user_sockets[user_id].discard(ws)
            self._role_sockets[role].discard(ws)
            if not self._user_sockets[user_id]:
                self._user_sockets.pop(user_id, None)

    async def send_to_user(self, user_id: int, message: dict[str, Any]) -> None:
        sockets = list(self._user_sockets.get(user_id, ()))
        if not sockets:
            return
        text = _dump(message)
        await asyncio.gather(*[_safe_send(ws, text) for ws in sockets], return_exceptions=True)

    async def broadcast_role(self, role: str, message: dict[str, Any]) -> None:
        sockets = list(self._role_sockets.get(role, ()))
        if not sockets:
            return
        text = _dump(message)
        await asyncio.gather(*[_safe_send(ws, text) for ws in sockets], return_exceptions=True)


def _dump(message: dict[str, Any]) -> str:
    return json.dumps(message, default=_json_default, ensure_ascii=False)


def _json_default(obj: Any) -> Any:
    if isinstance(obj, Decimal):
        return float(obj)
    if isinstance(obj, datetime):
        return obj.isoformat()
    if hasattr(obj, "value"):
        return obj.value
    raise TypeError(f"Type not serializable: {type(obj).__name__}")


async def _safe_send(ws: WebSocket, text: str) -> None:
    try:
        await ws.send_text(text)
    except Exception as exc:
        logger.debug("WebSocket send failed: %s", exc)


manager = WebSocketManager()
