#!/bin/sh
set -e
# On Render the public address is given as RENDER_EXTERNAL_URL.
[ -z "$SITE_URL" ] && [ -n "$RENDER_EXTERNAL_URL" ] && export SITE_URL="$RENDER_EXTERNAL_URL"
# In the Docker image the database tools live in /tools; elsewhere use the project's own.
if [ -x /tools/node_modules/.bin/prisma ]; then PRISMA=/tools/node_modules/.bin/prisma; TSX=/tools/node_modules/.bin/tsx; else PRISMA="npx prisma"; TSX="npx tsx"; fi
# Create or update the database tables, then start the app.
$PRISMA migrate deploy
# Demo data only when asked, and only into an empty database.
if [ "$SEED_DEMO" = "1" ] && node src/lib/seed-guard.cjs; then
  NODE_PATH=/tools/node_modules $TSX prisma/seed.ts
fi
if [ -f server.js ]; then
  HOSTNAME=0.0.0.0 exec node server.js
fi
exec npx next start -p "${PORT:-3000}"
