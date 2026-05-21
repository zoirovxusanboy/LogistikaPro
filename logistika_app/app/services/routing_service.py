import logging
from dataclasses import dataclass
from typing import Optional

import httpx

from app.core.config import settings
from app.services.courier_service import haversine_km

logger = logging.getLogger(__name__)


@dataclass
class RouteResult:
    distance_km: float
    duration_min: int
    geometry: Optional[dict]


async def get_route(
    pickup_lat: float, pickup_lng: float, dropoff_lat: float, dropoff_lng: float
) -> RouteResult:
    url = (
        f"{settings.OSRM_BASE_URL}/route/v1/driving/"
        f"{pickup_lng},{pickup_lat};{dropoff_lng},{dropoff_lat}"
        "?overview=full&geometries=geojson&alternatives=false&steps=false"
    )
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            r = await client.get(url)
            r.raise_for_status()
            data = r.json()
        if data.get("code") != "Ok" or not data.get("routes"):
            raise ValueError("OSRM: yo'nalish topilmadi")
        route = data["routes"][0]
        return RouteResult(
            distance_km=route["distance"] / 1000.0,
            duration_min=int(route["duration"] / 60.0),
            geometry=route.get("geometry"),
        )
    except Exception as exc:
        logger.warning("OSRM xato, Haversine fallback ishlatilmoqda: %s", exc)
        distance = haversine_km(pickup_lat, pickup_lng, dropoff_lat, dropoff_lng)
        return RouteResult(
            distance_km=distance,
            duration_min=int((distance / 30.0) * 60),
            geometry=None,
        )
