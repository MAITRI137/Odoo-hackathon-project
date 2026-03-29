#!/usr/bin/env bash
set -Eeuo pipefail

export PGDATA="${PGDATA:-/var/lib/postgresql/data}"
export POSTGRES_USER="${POSTGRES_USER:-expenseflow}"
export POSTGRES_PASSWORD="${POSTGRES_PASSWORD:-expenseflow}"
export POSTGRES_DB="${POSTGRES_DB:-expenseflow}"
export NEXTAUTH_SECRET="${NEXTAUTH_SECRET:-expenseflow-docker-secret}"
export UPLOAD_DIR="${UPLOAD_DIR:-/app/public/uploads}"
export DATABASE_URL="${DATABASE_URL:-postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@127.0.0.1:5432/${POSTGRES_DB}?schema=public}"

if [ -n "${NEXTAUTH_URL:-}" ]; then
  export NEXTAUTH_URL
else
  unset NEXTAUTH_URL || true
fi

POSTGRES_BIN="${POSTGRES_BIN:-$(command -v postgres || find /usr/lib/postgresql -maxdepth 4 -type f -name postgres | sort | tail -1 || true)}"
INITDB_BIN="${INITDB_BIN:-$(command -v initdb || find /usr/lib/postgresql -maxdepth 4 -type f -name initdb | sort | tail -1 || true)}"
PSQL_BIN="${PSQL_BIN:-$(command -v psql || find /usr/lib/postgresql -maxdepth 4 -type f -name psql | sort | tail -1 || true)}"
PG_ISREADY_BIN="${PG_ISREADY_BIN:-$(command -v pg_isready || find /usr/lib/postgresql -maxdepth 4 -type f -name pg_isready | sort | tail -1 || true)}"

if [ -z "${POSTGRES_BIN}" ] || [ -z "${INITDB_BIN}" ] || [ -z "${PSQL_BIN}" ] || [ -z "${PG_ISREADY_BIN}" ]; then
  echo "PostgreSQL binaries were not found in the container image." >&2
  exit 1
fi

mkdir -p "${PGDATA}" "${UPLOAD_DIR}" "/app/.cache/expenseflow" "/var/run/postgresql"
chown -R postgres:postgres "${PGDATA}" "/var/run/postgresql"

mkdir -p /app/.next/standalone/.next
mkdir -p /app/.next/standalone/node_modules
mkdir -p /app/.next/standalone/node_modules/tesseract.js-core
ln -sfn /app/.next/static /app/.next/standalone/.next/static
ln -sfn /app/public /app/.next/standalone/public
for core_asset in \
  tesseract-core-lstm.wasm \
  tesseract-core-lstm.wasm.js \
  tesseract-core-simd-lstm.wasm \
  tesseract-core-simd-lstm.wasm.js \
  tesseract-core-simd.wasm \
  tesseract-core-simd.wasm.js \
  tesseract-core.wasm \
  tesseract-core.wasm.js
do
  ln -sfn "/app/node_modules/tesseract.js-core/${core_asset}" "/app/.next/standalone/node_modules/tesseract.js-core/${core_asset}"
done

if [ ! -s "${PGDATA}/PG_VERSION" ]; then
  echo "Initializing embedded PostgreSQL data directory..."
  runuser -u postgres -- "${INITDB_BIN}" -D "${PGDATA}" >/dev/null
  {
    echo "host all all 127.0.0.1/32 scram-sha-256"
    echo "host all all ::1/128 scram-sha-256"
  } >> "${PGDATA}/pg_hba.conf"
  echo "listen_addresses = '127.0.0.1'" >> "${PGDATA}/postgresql.conf"
fi

echo "Starting embedded PostgreSQL..."
runuser -u postgres -- "${POSTGRES_BIN}" -D "${PGDATA}" &
POSTGRES_PID=$!

cleanup() {
  if kill -0 "${POSTGRES_PID}" >/dev/null 2>&1; then
    kill "${POSTGRES_PID}" >/dev/null 2>&1 || true
    wait "${POSTGRES_PID}" >/dev/null 2>&1 || true
  fi
}

trap cleanup EXIT INT TERM

until "${PG_ISREADY_BIN}" -h 127.0.0.1 -p 5432 -U postgres >/dev/null 2>&1; do
  sleep 1
done

runuser -u postgres -- "${PSQL_BIN}" -v ON_ERROR_STOP=1 --username postgres --dbname postgres <<SQL
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${POSTGRES_USER}') THEN
    CREATE ROLE "${POSTGRES_USER}" LOGIN PASSWORD '${POSTGRES_PASSWORD}';
  ELSE
    ALTER ROLE "${POSTGRES_USER}" WITH LOGIN PASSWORD '${POSTGRES_PASSWORD}';
  END IF;
END
\$\$;
SELECT 'CREATE DATABASE "${POSTGRES_DB}" OWNER "${POSTGRES_USER}"'
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = '${POSTGRES_DB}')\gexec
SQL

echo "Syncing database schema..."
npx prisma db push --skip-generate

USER_COUNT="$(
  node - <<'NODE'
const { PrismaClient } = require("@prisma/client");

async function main() {
  const db = new PrismaClient();
  try {
    const count = await db.user.count();
    process.stdout.write(String(count));
  } finally {
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
NODE
)"

if [ "${USER_COUNT:-0}" = "0" ]; then
  echo "Seeding demo data..."
  npm run db:seed
fi

echo "Starting ExpenseFlow..."
HOSTNAME=0.0.0.0 PORT=3000 node .next/standalone/server.js &
APP_PID=$!
wait "${APP_PID}"
