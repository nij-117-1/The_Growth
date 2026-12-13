# syntax=docker/dockerfile:1
# Production image for the Growth web app (Next.js 16, Node 22).
#
# Build:  docker build -t growth-webui:latest .
# Run:    docker run --env-file .env.local -p 3000:3000 -v "$PWD/data:/app/data" growth-webui:latest
#
# All persistent data lives under /app/data. Mount it as a volume so it
# survives image upgrades.

# ---- 1. Install all dependencies (dev deps are needed to build) ----
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ---- 2. Build the Next.js app ----
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# NEXT_PUBLIC_* values are compiled into the browser bundle, so they must be
# known at build time. Pass them with --build-arg or in docker-compose.yml.
ARG NEXT_PUBLIC_APP_URL=""
ARG NEXT_PUBLIC_APP_MODE=""
ARG NEXT_PUBLIC_CLIENT_ID=""
ARG NEXT_PUBLIC_LOCAL_OIDC_URL=""
ARG NEXT_PUBLIC_LOGOUT_URL=""
ARG NEXT_PUBLIC_AUTH_USER_HEADER=""
ARG NEXT_PUBLIC_AUTH_EMAIL_HEADER=""
ARG NEXT_PUBLIC_AUTH_GROUPS_HEADER=""
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build \
 && npm prune --omit=dev

# ---- 3. Runtime image ----
FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    USER_DATA_DIR=/app/data/user-data \
    USERS_JSON_PATH=/app/data/users.json \
    AI_SETTINGS_JSON_PATH=/app/data/ai-settings.json \
    AGENTS_JSON_PATH=/app/data/agents.json \
    AGENT_MEMORY_DB_PATH=/app/data/mastra.db
WORKDIR /app

# Create the data directory owned by the non-root "node" user (uid 1000).
RUN mkdir -p /app/data && chown node:node /app/data

COPY --from=build --chown=node:node /app/package.json ./package.json
COPY --from=build --chown=node:node /app/next.config.ts ./next.config.ts
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/.next ./.next
COPY --from=build --chown=node:node /app/public ./public

VOLUME ["/app/data"]
USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/').then(r => process.exit(r.status < 500 ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node_modules/.bin/next", "start", "-H", "0.0.0.0", "-p", "3000"]
