# FindMyDeal in local mode: the web app and the API in one container, no cloud account and no keys needed.
# Build:  docker compose build      Run:  docker compose up      Open:  http://localhost:3000
# Layout inside the image mirrors the repository (core, backend, frontend) so the file: dependencies resolve.

# ---- build: compile core, backend and the web app ----
FROM node:22-alpine AS build
WORKDIR /app
COPY core/package.json core/package-lock.json core/tsconfig.json core/
COPY backend/package.json backend/package-lock.json backend/tsconfig.json backend/
COPY frontend/package.json frontend/package-lock.json frontend/
RUN npm ci --prefix core --no-audit --no-fund \
 && npm ci --prefix backend --no-audit --no-fund \
 && npm ci --prefix frontend --no-audit --no-fund
COPY core/src core/src
COPY backend/src backend/src
COPY frontend/ frontend/
RUN cd core && npx tsc -p tsconfig.json \
 && cd ../backend && npx tsc -p tsconfig.json \
 && cd ../frontend && npm run build

# ---- production dependencies only (no eslint, jest, vite, ...) ----
FROM node:22-alpine AS deps
WORKDIR /app
COPY core/package.json core/package-lock.json core/
COPY backend/package.json backend/package-lock.json backend/
COPY --from=build /app/core/lib core/lib
RUN npm ci --omit=dev --prefix core --no-audit --no-fund \
 && npm ci --omit=dev --prefix backend --no-audit --no-fund

# ---- runtime ----
FROM node:22-alpine
ENV NODE_ENV=production PORT=3000
WORKDIR /app
COPY --from=deps /app/core core
COPY --from=deps /app/backend backend
COPY --from=build /app/backend/lib backend/lib
COPY --from=build /app/frontend/dist frontend/dist
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/healthz || exit 1
CMD ["node", "backend/lib/local/server.js"]
