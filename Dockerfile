# Shoshi platform: one image for website, client portal and back office.
# Build:  docker build -t shoshi .
# Easiest: docker compose up -d   (see docker-compose.yml)

FROM node:22-bookworm-slim AS deps
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci

FROM deps AS build
COPY . .
# The public address is baked into share previews of static pages, and the upload limit into the server.
# On Render the address comes from RENDER_EXTERNAL_URL when SITE_URL is not set.
ARG SITE_URL
ARG RENDER_EXTERNAL_URL
ARG MAX_UPLOAD_MB=50
ENV NEXT_TELEMETRY_DISABLED=1 MAX_UPLOAD_MB=$MAX_UPLOAD_MB STANDALONE=1
RUN SITE_URL="${SITE_URL:-${RENDER_EXTERNAL_URL:-http://localhost:3000}}" npm run build

# Only the database tools (migrations and demo data, which also needs bcryptjs), not the whole development toolbox.
FROM node:22-bookworm-slim AS tools
WORKDIR /tools
COPY package.json ./
RUN node -e "const p=require('./package.json');const d=p.devDependencies;require('fs').writeFileSync('package.json',JSON.stringify({private:true,dependencies:{prisma:d.prisma,tsx:d.tsx,bcryptjs:p.dependencies.bcryptjs}}))" \
 && npm install --omit=dev --no-audit --no-fund && npm cache clean --force

FROM node:22-bookworm-slim AS run
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/* \
 && mkdir -p /data/uploads && chown node:node /data /data/uploads
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 TZ=Asia/Baghdad UPLOAD_DIR=/data/uploads PORT=3000
COPY --from=tools --chown=node:node /tools /tools
# The standalone server brings only the packages it uses.
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/prisma ./prisma
COPY --from=build --chown=node:node /app/src/lib/seed-guard.cjs ./src/lib/seed-guard.cjs
COPY --chown=node:node docker-entrypoint.sh ./
USER node
VOLUME /data
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s CMD node -e "fetch('http://localhost:3000/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["./docker-entrypoint.sh"]
