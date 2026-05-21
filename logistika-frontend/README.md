# Logistika Frontend

Yetkazib berish platformasi UI (Next.js 14 + Tailwind + Leaflet + Zustand).

## Tezkor boshlash
```bash
cp .env.local .env.local   # NEXT_PUBLIC_API_URL ni tekshiring
npm install
npm run dev
# http://localhost:3000
```

## Sahifalar
- `/` — landing
- `/login`, `/register/customer`, `/register/courier`, `/verify-email`
- `/customer` — bosh sahifa, `/customer/new-order`, `/customer/orders`, `/customer/orders/[id]`
- `/courier` — mobil-friendly dashboard (online toggle, GPS), `/courier/orders/[id]`, `/courier/history`
- `/dispatcher` — operatsion markaz, `/dispatcher/orders`, `/dispatcher/orders/[id]` (xarita + biriktirish), `/dispatcher/couriers`, `/dispatcher/activations`
- `/admin` — dashboard, `/admin/stats` (Recharts grafiklari), `/admin/users`, `/admin/staff`

## Strukturasi
```
src/
  app/             Next.js app router
  components/
    auth/          AuthLayout
    layout/        AppShell (sidebar + topbar + bildirishnomalar)
    maps/          MapView (Leaflet) + DynamicMap (SSR-safe)
    ui/            Button, Card, Input, Badge, Toast, Spinner, StatCard
  hooks/           useCourierGps (GPS streaming)
  lib/             api (axios + auth interceptor), services (typed API), utils
  store/           auth (zustand)
  types/           backend schemalar mappingi
```

## Real-time
- `WS_URL` orqali WebSocket — order assignment va kuryer joylashuvi
- Web Push: `notifications.subscribe()` orqali (VAPID key backend'dan)

## Build
```bash
npm run build && npm start
```

Yoki Docker: `docker build -t logistika-web .`
