# Weave

AI-powered real-time collaborative workspace combining real-time communication, freehand & structured visual whiteboarding, and context-aware AI assistance.

## Workspace Layout

- `apps/web` — Next.js frontend (planned: `SW-002`)
- `apps/server` — Express + Socket.IO + Hocuspocus backend (planned: `SW-003`)
- `packages/shared` — Shared Zod schemas, API DTOs, error codes, and real-time types

## Scripts

```bash
pnpm -r typecheck
pnpm -r lint
pnpm -r test
pnpm format:check
```
