# AWS EC2 ga deploy qilish

Faqat HTTP, IP orqali — `http://SERVER_IP:3000` (frontend), `http://SERVER_IP:8000` (backend).

## 1. EC2 instance tayyorlash

- **OS:** Ubuntu 22.04 LTS
- **Tip:** t3.small (2 GB RAM) yoki t3.medium tavsiya etiladi
- **Disk:** 20 GB (gp3)
- **Security Group inbound qoidalari:**
  - `22` — SSH (faqat sizning IP'dan)
  - `3000` — Frontend (0.0.0.0/0)
  - `8000` — Backend (0.0.0.0/0)

## 2. Serverda Docker o'rnatish

SSH bilan kirib:

```bash
sudo apt update && sudo apt upgrade -y
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
# Qayta login qiling (yoki: newgrp docker)
```

## 3. Loyihani serverga ko'chirish

Local kompyuteringizdan:

```bash
# Faqat backup va node_modules'siz nusxa
rsync -avz --exclude='.venv' --exclude='node_modules' --exclude='.next' \
  --exclude='*.backup_*' --exclude='.git' \
  ./Logistika/ ubuntu@SERVER_IP:~/Logistika/
```

Yoki `git clone` bilan.

## 4. .env yaratish

Serverda:

```bash
cd ~/Logistika
cp .env.example .env
nano .env
```

**Albatta o'zgartiring:**

```env
SERVER_IP=13.51.123.45            # ← AWS public IP'ngiz
POSTGRES_PASSWORD=mustahkam-parol
SECRET_KEY=$(openssl rand -hex 32)  # qiymatini natija bilan almashtiring
SMTP_USER=youremail@gmail.com
SMTP_PASSWORD=gmail-app-password
```

> **Eslatma:** `SECRET_KEY` qiymati uzun random string bo'lishi shart. `openssl rand -hex 32` chiqarib bering, natijani `.env`'ga yozing.

## 5. Ishga tushirish

```bash
cd ~/Logistika
docker compose up -d --build
```

**Birinchi marta ~3-5 daqiqa** oladi (npm install + next build + python install).

Statusni tekshirish:

```bash
docker compose ps
docker compose logs -f api    # backend loglari
docker compose logs -f web    # frontend loglari
```

## 6. Foydalanish

- **Frontend:** `http://SERVER_IP:3000`
- **Backend API docs:** `http://SERVER_IP:8000/docs`
- **Backend health:** `http://SERVER_IP:8000/health`

## 7. Test ma'lumotlari (ixtiyoriy)

Bazaga 4 ta test foydalanuvchi qo'shish (parol = `admin1`):

```bash
docker compose exec api python seed.py
```

Foydalanuvchilar:
- `admin@logistika.uz` — Admin
- `dispetcher@logistika.uz` — Dispetcher
- `curyer@logistika.uz` — Kuryer (pre-approved)
- `mijoz@logistika.uz` — Mijoz

## Foydali buyruqlar

```bash
# To'xtatish
docker compose down

# Bazani saqlab to'xtatish va qayta ishga tushirish
docker compose restart

# Hammasini o'chirish (volume ham — DB ma'lumoti yo'qoladi!)
docker compose down -v

# Faqat bitta servisni rebuild qilish
docker compose up -d --build api
docker compose up -d --build web

# Postgres'ga konsoldan kirish
docker compose exec db psql -U postgres logistika

# Loglarni tozalash
docker compose logs --tail=200 api
```

## Yangilanish chiqarganda

```bash
cd ~/Logistika
git pull   # yoki rsync bilan yangi versiyani ko'chiring
docker compose up -d --build
```

## Muammoni hal qilish

**"Network error" yoki CORS bloklash:**
- `.env`'da `SERVER_IP` to'g'ri yozilganini tekshiring
- Container'larni rebuild qiling: `docker compose up -d --build`
- Frontend build vaqtida `NEXT_PUBLIC_API_URL` baked bo'ladi — IP o'zgarsa rebuild kerak

**Frontend ochilmaydi:**
- `docker compose logs web` ko'rib chiqing
- Security group'da port 3000 ochiqligini tekshiring

**Backend bazaga ulana olmaydi:**
- `docker compose logs db` — postgres tayyormi?
- `docker compose ps` — `db` healthy bo'lishi kerak

**Email ketmaydi:**
- Gmail App Password yarating: https://myaccount.google.com/apppasswords
- `SMTP_USER` va `SMTP_PASSWORD`'ni `.env`'ga yozing
- API'ni rebuild qiling: `docker compose up -d api`

## Resurs sarfi

Tipik ishlatish (boş holatda):
- Postgres: ~50 MB RAM
- Backend: ~150 MB RAM
- Frontend: ~250 MB RAM
- **Jami: ~500 MB**

t3.small (2 GB RAM) bemalol yetadi.
