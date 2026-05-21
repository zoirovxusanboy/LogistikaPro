# Logistika

Yetkazib berish platformasi MVP — to'rt rolli (mijoz, kuryer, dispetcher, admin), real-time GPS, email tasdiqlash, Web Push, OSRM yo'nalish, narx hisoblash.

## Stack
- **Backend:** FastAPI + async SQLAlchemy 2.0 + PostgreSQL + WebSocket
- **Frontend:** Next.js 14 + Tailwind + Leaflet + Zustand + Recharts
- **Bepul servislar:** OSRM ommaviy demo · Gmail SMTP · Web Push (VAPID) · OpenStreetMap tile

## Ishga tushirish

### 1. Docker Compose (eng oson)
```bash
cp logistika_app/.env.example logistika_app/.env  # SMTP_USER/SMTP_PASSWORD kiriting
docker compose up --build
# Frontend: http://localhost:3000
# API:      http://localhost:8000/docs
```

### 2. Lokal (PostgreSQL allaqachon ishlayotgan bo'lsa)
```bash
# Backend
cd logistika_app
cp .env.example .env
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
createdb logistika
uvicorn app.main:app --reload

# Frontend (alohida terminal)
cd logistika-frontend
npm install && npm run dev
```

Yoki bir buyruq bilan: `./start.sh`

## Asosiy xususiyatlar

| Xususiyat | Qayerda |
|---|---|
| Mijoz/kuryer email kod tasdiqlash | `services/verification_service.py`, `/auth/verify-email` |
| Kuryer dispetcher faollashtirish | `/dispatcher/couriers/pending`, `/review` |
| Manzil + masofa + narx (OSRM) | `services/routing_service.py`, `/customer/route-estimate` |
| Eng yaqin kuryer biriktirish | `/dispatcher/orders/{id}/nearest-couriers` |
| Kuryer GPS streaming | `useCourierGps` hook → `/courier/location` |
| Real-time bildirishnoma | WebSocket `/ws` + Web Push (`pywebpush`) |
| Mijoz ma'lumotini eskalatsiya | `/courier/orders/{id}/escalate` → `/customer/orders/{id}/confirm-update` (email kod bilan) |
| Admin statistika | `/admin/stats?period=today\|week\|month\|all` |
| Admin yangi xodim yaratish | `/admin/staff` |

## Loyiha tuzilishi
```
logistika_app/        Backend (FastAPI)
logistika-frontend/   Frontend (Next.js)
docker-compose.yml    db + api + web
start.sh              Lokal dev launcher
```

## Sozlash maslahatlari
- **Gmail SMTP:** Google hisobida 2FA + "App password" yarating, `SMTP_PASSWORD`'ga kiriting.
- **Web Push (ixtiyoriy):** `python -m pywebpush --gen-vapid-key` orqali kalit yarating va `.env`'ga qo'shing.
- **Production:** `SECRET_KEY` ni `openssl rand -hex 32` bilan yangilang. `DEBUG=false`, `APP_ENV=production`.

## Deploy
- **Render/Railway/Fly.io** — `Dockerfile`'lardan birini ishlating.
- **Vercel** — frontend uchun (`logistika-frontend` ni alohida deploy qilish).
- **Supabase/Neon** — bepul Postgres (`DATABASE_URL` ni o'zgartiring).

Backend'da 49 ta endpoint, frontend'da 4 ta rol uchun to'liq UI. To'liq API ro'yxati: `http://localhost:8000/docs`.
