# Weave

AI-powered real-time collaborative workspace combining real-time communication, freehand & structured visual whiteboarding, and context-aware AI assistance.

## Workspace Layout

- `apps/web` — Next.js frontend (`@weave/web`, added in `SW-002`)
- `apps/server` — Express backend (`@weave/server`, `SW-003`; Socket.IO + Hocuspocus planned)
- `packages/shared` — Shared Zod schemas, API DTOs, error codes, and real-time types

## Local development

```bash
cp .env.example .env
cp apps/web/.env.example apps/web/.env
cp apps/server/.env.example apps/server/.env
docker compose --env-file .env -f infra/docker-compose.yml up -d # postgres + redis
pnpm --filter @weave/web dev # http://localhost:3000
pnpm --filter @weave/server dev # PORT comes from apps/server/.env
```

The server validates all env vars on boot (`apps/server/src/common/config/env.ts`) and fails fast.
The Next.js origin proxies `/api/v1/*` to `BACKEND_URL` so refresh cookies stay first-party.
`GET /api/v1/health` is available once the server is running.

Stop local infra with `docker compose --env-file .env -f infra/docker-compose.yml down`.

## Scripts

```bash
pnpm -r typecheck
pnpm -r lint
pnpm -r test
pnpm format:check
```
