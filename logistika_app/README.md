# Logistika API

Yetkazib berish platformasi backend (FastAPI + asyncpg + WebSocket).

## Stack
- FastAPI 0.115+, async SQLAlchemy 2.0, asyncpg, Pydantic v2
- PostgreSQL 16
- JWT auth + bcrypt
- OSRM (yo'nalish, bepul demo) + Haversine fallback
- Gmail SMTP (app password)
- Web Push (VAPID, ixtiyoriy)
- WebSocket real-time (Redis'siz, single-instance)

## Tezkor boshlash
```bash
cp .env.example .env       # SMTP_USER/SMTP_PASSWORD ni kiriting
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
createdb logistika
uvicorn app.main:app --reload
# http://localhost:8000/docs
```

Yoki Docker:
```bash
docker compose up --build   # repo root'dan
```

## Strukturasi
```
app/
  core/        config, security, exceptions
  db/          async session
  models/      user, order, verification, notification, location, enums
  schemas/     pydantic v2
  services/    auth, verification, courier, courier_workflow, dispatch,
               order, routing, pricing, push, realtime, stats, email
  api/v1/      auth, customer, courier, dispatcher, admin, realtime
```

## Asosiy oqimlar

**Mijoz ro'yxat:** `POST /auth/register/customer` → email kod → `POST /auth/verify-email` → `POST /auth/login`

**Kuryer ro'yxat:** `POST /auth/register/courier` → email kod → tasdiq → dispetcher `POST /dispatcher/couriers/{id}/review` → `is_active=true` → login

**Buyurtma:** mijoz `POST /customer/route-estimate` (narx ko'radi) → `POST /customer/orders` → dispetcher `GET /dispatcher/orders/{id}/nearest-couriers` → `POST /dispatcher/orders/{id}/assign` → kuryer `POST /courier/orders/{id}/{pickup,start,deliver,complete}`

**Eskalatsiya:** kuryer `POST /courier/orders/{id}/escalate` → mijoz emailga kod oladi → `POST /customer/orders/{id}/confirm-update` (kod bilan)

**Real-time:** `WS /ws?token=...` — `order.assigned`, `order.status`, `courier.location` event'lari

## Endpointlar (49)
`http://localhost:8000/docs` da to'liq ro'yxat.
