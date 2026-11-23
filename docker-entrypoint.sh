#!/bin/sh
set -e
# Create or update the database tables, then start the app.
npx prisma migrate deploy
# Demo data only when asked, and only into an empty database.
if [ "$SEED_DEMO" = "1" ] && node src/lib/seed-guard.cjs; then
  npx tsx prisma/seed.ts
fi
exec npx next start -p "${PORT:-3000}"
