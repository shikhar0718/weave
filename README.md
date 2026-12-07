# Weave

AI-powered real-time collaborative workspace combining real-time communication, freehand & structured visual whiteboarding, and context-aware AI assistance.

## Workspace Layout

- `apps/web` — Next.js frontend (`@weave/web`, added in `SW-002`)
- `apps/server` — Express + Socket.IO + Hocuspocus backend (planned: `SW-003`)
- `packages/shared` — Shared Zod schemas, API DTOs, error codes, and real-time types

## Frontend development

```bash
cp apps/web/.env.example apps/web/.env
pnpm --filter @weave/web dev
```

The Next.js origin proxies `/api/v1/*` to `BACKEND_URL` so refresh cookies stay first-party.
The backend is not scaffolded until `SW-003`, so proxied calls will fail until then.

## Scripts

```bash
pnpm -r typecheck
pnpm -r lint
pnpm -r test
pnpm format:check
```
