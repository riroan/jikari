# syntax=docker/dockerfile:1.7

FROM oven/bun:1.2-alpine AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM oven/bun:1.2-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# The repo has no public/ yet, but the runner stage copies it — create it so
# that COPY doesn't fail with "/app/public: not found".
RUN mkdir -p public && bun run build

FROM oven/bun:1.2-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup -S nodejs && adduser -S nextjs -G nodejs

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/scripts ./scripts
COPY --from=builder --chown=nextjs:nodejs /app/lib ./lib
# Seed import (scripts/import-all.ts) runs inside this image during deploy:
# it reads data/ and needs two packages the standalone bundle prunes.
COPY --from=builder --chown=nextjs:nodejs /app/data ./data
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/zod ./node_modules/zod
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/wanakana ./node_modules/wanakana

USER nextjs
EXPOSE 3000

CMD ["bun", "server.js"]
