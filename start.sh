#!/bin/bash
# Logistika loyihasini ishga tushirish (lokal dev)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

DB_URL="${DATABASE_URL:-postgresql://postgres:admin@localhost:5432/logistika}"
PG_USER="${PGUSER:-postgres}"
PG_PASS="${PGPASSWORD:-admin}"
PG_DB="${PGDATABASE:-logistika}"

echo "=== Logistika lokal ishga tushish ==="

echo "[1/4] PostgreSQL ulanishi..."
if PGPASSWORD="$PG_PASS" psql -U "$PG_USER" -h localhost -p 5432 -d postgres -c "SELECT 1;" > /dev/null 2>&1; then
  echo "  OK"
else
  echo "  XATO: PostgreSQL ishlamayapti. 'sudo systemctl start postgresql' bajaring."
  exit 1
fi

echo "[2/4] '$PG_DB' bazasini tayyorlash (yaratish kerak bo'lsa)..."
PGPASSWORD="$PG_PASS" psql -U "$PG_USER" -h localhost -p 5432 -d postgres -tc "SELECT 1 FROM pg_database WHERE datname='$PG_DB'" \
  | grep -q 1 || PGPASSWORD="$PG_PASS" createdb -U "$PG_USER" -h localhost -p 5432 "$PG_DB"

echo "[3/4] Backend (FastAPI) start..."
cd "$ROOT/logistika_app"
if [ ! -f .venv/bin/python ]; then
  echo "  '.venv' yo'q. Yarating: python -m venv .venv && .venv/bin/pip install -r requirements.txt"
  exit 1
fi
nohup .venv/bin/python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000 \
  > /tmp/logistika_backend.log 2>&1 &
BACKEND_PID=$!
echo "  PID: $BACKEND_PID"

echo "[4/4] Frontend (Next.js) start..."
cd "$ROOT/logistika-frontend"
if [ ! -d node_modules ]; then
  echo "  node_modules yo'q. 'npm install' bajaring."
  kill "$BACKEND_PID" 2>/dev/null || true
  exit 1
fi
nohup npm run dev > /tmp/logistika_frontend.log 2>&1 &
FRONTEND_PID=$!
echo "  PID: $FRONTEND_PID"

cat <<EOF

=== Ishga tushdi ===
  Frontend : http://localhost:3000
  Backend  : http://localhost:8000
  API docs : http://localhost:8000/docs

Loglar:
  tail -f /tmp/logistika_backend.log
  tail -f /tmp/logistika_frontend.log

To'xtatish:
  kill $BACKEND_PID $FRONTEND_PID
EOF
