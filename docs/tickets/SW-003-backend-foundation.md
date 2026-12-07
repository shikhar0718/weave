# SW-003 — Backend Foundation (`apps/server`)

| Field            | Value                                                                       |
| ---------------- | --------------------------------------------------------------------------- |
| Status           | Done — minimal running backend + health endpoint                            |
| Sprint           | 1                                                                           |
| Branch           | `feature/SW-003-backend-foundation` off `develop`                           |
| Commit           | `feat(SW-003): scaffold Express backend foundation`                         |
| Depends on       | `SW-001` (monorepo + `@weave/shared`)                                       |
| Reference layout | [CPNudge backend](https://github.com/shikhar0718/CPNudge/tree/main/backend) |

---

## 1. What was built

A runnable Express 5 + TypeScript backend with **one endpoint**: `GET /api/v1/health`.

Following the CPNudge convention, code is split into:

- `src/common/` — cross-cutting middleware only
- `src/modules/health/` — the single feature slice

No auth/user modules, DTOs, registries, Prisma, env validation or token helpers — those belong
to later tickets.

### Files (complete set)

```text
apps/server/
├── .env.example                             # PORT=3001 (committed template)
├── .env                                     # local PORT value (git-ignored)
└── src/
    ├── app.ts                               # createApp(): helmet, cors, request-id, pino-http,
    │                                        # express.json, cookie-parser, health router, errors
    ├── server.ts                            # listens on PORT from .env only (fail-fast)
    ├── common/middleware/
    │   ├── errors.middleware.ts             # 500 / 400 for malformed JSON, with requestId
    │   ├── not-found-error.middleware.ts    # 404 with requestId
    │   └── index.ts                         # barrel
    └── modules/health/
        ├── health.controller.ts             # getHealth -> 200 JSON
        ├── health.service.ts                # HealthResponse builder
        ├── health.routes.ts                 # healthRouter
        ├── health.test.ts                   # Supertest checks
        └── index.ts                         # barrel
```

### Conventions

- Every folder has an `index.ts` barrel.
- ESM with `NodeNext`: relative imports use `.js` extensions (e.g. `./health.service.js`).
- Response/error shapes come from `@weave/shared`: `API_PREFIX`, `HealthResponse`,
  `createApiError`, `ErrorCode`.

---

## 2. Contract

```http
GET /api/v1/health
HTTP/1.1 200 OK
Content-Type: application/json

{ "ok": true, "service": "weave-server", "timestamp": "2026-12-10T09:00:00.000Z" }
```

Unknown route → `404 { "error": { "code": "NOT_FOUND", "message": "Route not found" } }`
Malformed JSON → `400 { "error": { "code": "VALIDATION_ERROR", "message": "Malformed JSON body" } }`

---

## 3. Verification

```bash
cp apps/server/.env.example apps/server/.env # once, if .env is missing
pnpm --filter @weave/server typecheck
pnpm --filter @weave/server lint
pnpm --filter @weave/server build
pnpm --filter @weave/server test
pnpm typecheck && pnpm lint && pnpm test && pnpm format:check

pnpm --filter @weave/server dev
curl http://localhost:3001/api/v1/health
```

Live check passed: `200 {"ok":true,"service":"weave-server","timestamp":...}`.

---

## 4. Deliberately deferred

All SW-003 middleware is now imported in `app.ts`: `helmet`, `cors`, request-id, `pino-http`,
`express.json`, `cookie-parser`, plus the 404 and error handlers.

Deferred to later tickets: Zod env config (`SW-004`), Prisma and `/health/ready` (`SW-005`),
auth/user modules and real auth logic (`SW-006`–`SW-008`), Socket.IO/Hocuspocus.

The Next.js app proxies `/api/v1/*` to `http://localhost:3001` (see `apps/web/.env.example`),
so the backend stays on port 3001 in dev.
