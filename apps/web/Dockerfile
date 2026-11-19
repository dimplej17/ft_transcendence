# syntax=docker/dockerfile:1

# ── build ───────────────────────────────────────────────────────────────────
FROM node:24-slim AS build
RUN corepack enable
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 HUSKY=0 NEXT_TELEMETRY_DISABLED=1
WORKDIR /repo
# Lockfile first for layer caching (same idea as apps/api/Dockerfile).
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch
COPY . .
RUN pnpm install --offline --frozen-lockfile \
 && pnpm --filter @ft/core build \
 && pnpm --filter @ft/web build

# Create a production dependency folder for the custom runtime server.
RUN pnpm --filter @ft/web deploy --prod --legacy /web-out

# ── runtime ─────────────────────────────────────────────────────────────────
FROM node:24-slim AS runtime
# The custom server binds explicitly to every container interface and serves TLS.
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000
WORKDIR /app
COPY --from=build --chown=node:node /web-out ./
COPY --from=build --chown=node:node /repo/apps/web/.next ./.next
# Never run as root: 1000 is the base image's built-in "node" user.
COPY --chown=node:node apps/web/server.cjs ./server.cjs
USER 1000
EXPOSE 3000
CMD ["node", "server.cjs"]
