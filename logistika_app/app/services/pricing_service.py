from app.core.config import settings


def calculate_price(distance_km: float, weight_kg: float) -> float:
    base = settings.PRICE_BASE
    distance_part = distance_km * settings.PRICE_PER_KM
    weight_part = max(weight_kg - 1.0, 0.0) * settings.PRICE_PER_KG
    total = base + distance_part + weight_part
    return round(max(total, settings.PRICE_MIN), 2)
