# Logistika Loyihasi - Test Rejasi

## ✅ Hal qilingan muammolar:
1. **Database enum xatosi** - 'ADMIN' o'rniga 'admin' ishlatilishi
2. **deps.py xatosi** - Token validatsiyasi va error handling
3. **Security.py sintaksis xatosi** - jwt.encode to'g'rilandi

## 🚀 Ishga tushirish:

### Backend (FastAPI):
```bash
cd /home/valijony/GitHub/Logistika/logistika_app
source .venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend (Next.js):
```bash
cd /home/valijony/GitHub/Logistika/logistika-frontend
npm run dev
```

Yoki barchasini bir vaqtda:
```bash
bash /home/valijony/GitHub/Logistika/start.sh
```

## 🧪 Test qilish:

### 1. API Docs: http://localhost:8000/docs

### 2. Register va Login:
```bash
# Register
curl -X POST http://localhost:8000/users/register \
  -H "Content-Type: application/json" \
  -d '{"first_name":"Test","username":"test1","password":"test123","role":"customer"}'

# Login
curl -X POST http://localhost:8000/users/login \
  -H "Content-Type: application/json" \
  -d '{"username":"test1","password":"test123"}'
```

### 3. Frontend: http://localhost:3000
- Register: /register
- Login: /login
- Customer panel: /customer
- Courier panel: /courier
- Dispatcher panel: /dispatcher
- Admin panel: /admin

## 📋 Asosiy funksiyalar:

### Customer:
- ✅ Ro'yxatdan o'tish / Login
- ✅ Buyurtma berish
- ✅ Buyurtma holatini kuzatish
- ✅ Buyurtma tarixi
- ✅ Bekor qilish (pending)

### Courier:
- ✅ Login
- ✅ Buyurtmalarni ko'rish
- ✅ Qabul qilish (assigned -> in_progress)
- ✅ Joylashuv yuborish
- ✅ Yakunlash (completed)
- ✅ Real-time tracking

### Dispatcher:
- ✅ Login
- ✅ Barcha buyurtmalar
- ✅ Kuryer tayinlash
- ✅ Kuryerlar ro'yxati
- ✅ Aktivlashtirish
- ✅ Eng yaqin kuryer
- ✅ Statistika

### Admin:
- ✅ Login
- ✅ User CRUD
- ✅ Role o'zgartirish
- ✅ Statistika
- ✅ Real-time kuryer joylashuvi

## 🗄️ Database:
- PostgreSQL: `logistics_db`
- User: `postgres`
- Password: `admin`
- Port: `5432`

## ⚙️ Environment o'zgaruvchilari:
Backend `.env`:
```
DATABASE_URL=postgresql+asyncpg://postgres:admin@localhost:5432/logistics_db
```

Frontend `.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:8000
```
