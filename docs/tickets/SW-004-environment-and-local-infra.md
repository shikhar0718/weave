# SW-004 — Environment & Local Infra Configuration

| Field      | Value                                                                                                                                                                                                                                      |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Status     | Ready for implementation                                                                                                                                                                                                                   |
| Sprint     | 1                                                                                                                                                                                                                                          |
| Branch     | `feature/SW-004-env-local-infra` off `develop`                                                                                                                                                                                             |
| Commit     | `feat(SW-004): add env validation and local Docker infra`                                                                                                                                                                                  |
| Estimate   | ~2h                                                                                                                                                                                                                                        |
| Depends on | `SW-003` (server boots, `PORT` comes from `apps/server/.env`)                                                                                                                                                                              |
| Blueprint  | [Section 7, item 4](/C:/Users/shikh/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/388c45be-411b-430f-85b4-55d8eeaae974/weave-architecture-and-sprint-1.md:653) |

---

## 1. Goal

Make local development reproducible and safe:

1. `infra/docker-compose.yml` starts **Postgres 16 (alpine)** and **Redis 7 (alpine)**.
2. `.env.example` templates exist at **root**, **server**, and **web** levels.
3. `apps/server/src/common/config/env.ts` validates all server env vars with **Zod** and
   **fails fast** on missing/invalid values.
4. Unit tests prove `env.ts` rejects bad input and applies defaults.

**Out of scope:** Prisma schema/migrations (`SW-005`), auth logic (`SW-006`–`SW-008`), AI keys
usage (`SW-052`+), MinIO/S3 adapter, production deployment config.

---

## 2. Decisions locked for this ticket

- **Env module location:** `apps/server/src/common/config/env.ts` — keeps the `common/`
  convention you chose in SW-003. (The blueprint says `apps/server/src/config/env.ts`; if you
  prefer that exact path, swap it — but don't create both.)
- **Direct `zod` dependency:** add `zod` to `apps/server/package.json`. Today Zod is only a
  dependency of `@weave/shared`, and pnpm won't let the server import it directly.
- **Pure parser + module singleton:** export `parseEnv(source: NodeJS.ProcessEnv)` (pure,
  testable) and `env = parseEnv(process.env)` (validated at import time). Do **not** call
  `process.exit()` inside the parser — tests must be able to pass bad objects to it.
- **Fail-fast:** `server.ts` imports `{ env }` from `./common/config/env.js` and uses
  `env.PORT` / `env.LOG_LEVEL`. The import evaluates the validated singleton before the server
  listens, so a missing/invalid var throws immediately. `app.ts` stays free of env concerns,
  which keeps Supertest tests simple.
- **No `//` comments in `.env` files** — use `#`. (See the broken line in the current server
  template, section 3.)
- **Compose env source:** root `.env` + `docker compose --env-file .env -f infra/docker-compose.yml …`
  from the repo root. Only `.env.example` files are committed; real `.env` files are git-ignored.

---

## 3. Current state to fix

- `apps/server/.env.example` currently contains an invalid value:
  ```text
  PORT= write your backend port here // eg: 3001 or 5000
  ```
  Replace with `PORT=3001` plus a `#` comment, and update the stale comment that says
  "Used by src/index.ts" → `src/server.ts`.
- `apps/web/.env.example` has `BACKEND_URL=http://localhost:3001` — keep it, and add any new
  web variable listed below.
- `apps/server/.env` exists locally with `PORT=3001` — leave it; add the new keys to it (real
  values, never committed).
- No `infra/` directory exists yet.

---

## 4. Files to create / change

```text
.                                          # root
├── .env.example                           # NEW: Docker/Postgres/Redis defaults
└── infra/
    └── docker-compose.yml                 # NEW: postgres + redis

apps/server/
├── .env.example                           # FIX + expand
├── package.json                           # + zod dependency
└── src/
    ├── server.ts                          # imports env, uses env.PORT / env.LOG_LEVEL
    └── common/config/
        ├── env.ts                         # NEW: Zod schema + parseEnv + env
        └── env.test.ts                    # NEW: unit tests

apps/web/
└── .env.example                           # expand with NEXT_PUBLIC_* if needed
```

### 4.1 `apps/server/src/common/config/env.ts`

```ts
import { z } from "zod";

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535),
  DATABASE_URL: z.url(), // postgresql://user:pass@host:5432/weave?schema=public
  REDIS_URL: z.url(), // redis://localhost:6379
  JWT_SECRET: z.string().min(32), // HS256 access tokens, SW-006+
  ACCESS_TOKEN_TTL: z.string().default("15m"),
  REFRESH_TOKEN_TTL: z.string().default("7d"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  CORS_ORIGIN: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment variables:\n${issues}`);
  }
  return result.data;
}

export const env = parseEnv(process.env);
```

Notes:

- `z.coerce.number()` turns `"3001"` into `3001`; `.int().min(1).max(65535)` rejects junk.
- Use `z.string().min(32)` (not `z.url()`) for `JWT_SECRET`.
- If your Zod version lacks `z.url()`, use `z.string().url()` or a `z.string().startsWith("postgres")`
  refinement — keep it strict enough to catch a typo.
- `parseEnv` must be pure so tests never touch `process.exit` or real `process.env`.

### 4.2 `.env.example` templates

**Root `.env.example`** (consumed by Docker Compose):

```text
# Postgres
POSTGRES_USER=weave
POSTGRES_PASSWORD=weave
POSTGRES_DB=weave
POSTGRES_PORT=5432

# Redis
REDIS_PORT=6379
```

**`apps/server/.env.example`:**

```text
# Server
NODE_ENV=development
PORT=3001
LOG_LEVEL=info

# Infra (server runs on the host, so use localhost, not container names)
DATABASE_URL=postgresql://weave:weave@localhost:5432/weave?schema=public
REDIS_URL=redis://localhost:6379

# Auth (SW-006+). Use a long random value locally; never commit the real one.
JWT_SECRET=replace-with-at-least-32-characters-long-secret
ACCESS_TOKEN_TTL=15m
REFRESH_TOKEN_TTL=7d
```

**`apps/web/.env.example`:**

```text
# Express backend origin that /api/v1/* is proxied to
BACKEND_URL=http://localhost:3001
```

Keep `OPENROUTER_API_KEY`, model names and S3 settings out of these templates — they arrive with
the AI/storage tickets.

### 4.3 `infra/docker-compose.yml`

```yaml
services:
  postgres:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: ${POSTGRES_DB}
    ports:
      - "${POSTGRES_PORT:-5432}:5432"
    volumes:
      - weave-postgres-data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}"]
      interval: 5s
      timeout: 3s
      retries: 10

  redis:
    image: redis:7-alpine
    restart: unless-stopped
    ports:
      - "${REDIS_PORT:-6379}:6379"
    volumes:
      - weave-redis-data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 10

volumes:
  weave-postgres-data:
  weave-redis-data:
```

No MinIO — local dev storage is disk-based per the locked decision. No `version:` key (obsolete
in Compose v2). Alpine images keep the 16 GB Windows machine light.

### 4.4 `apps/server/src/common/config/env.test.ts`

Use Vitest. Cover:

- [ ] valid env object parses and returns coerced `PORT` as a number
- [ ] defaults applied (`NODE_ENV=development`, `LOG_LEVEL=info`, TTLs)
- [ ] missing `PORT` throws with a message naming the invalid variables
- [ ] invalid `PORT` values throw: `"abc"`, `"0"`, `"70000"`, `""`
- [ ] missing `DATABASE_URL` / `REDIS_URL` throws
- [ ] missing `JWT_SECRET` throws, and a too-short secret throws
- [ ] invalid `NODE_ENV` throws
- [ ] `parseEnv` does not mutate the object passed in

Helper shape:

```ts
const validEnv = {
  PORT: "3001",
  DATABASE_URL: "postgresql://weave:weave@localhost:5432/weave?schema=public",
  REDIS_URL: "redis://localhost:6379",
  JWT_SECRET: "local-development-secret-at-least-32-chars",
};
expect(() => parseEnv({})).toThrow(/Invalid environment variables/);
```

### 4.5 `apps/server/src/server.ts`

- [ ] Import `env` from `./common/config/env.js` and replace `Number(process.env.PORT)` /
      `process.env.LOG_LEVEL` with `env.PORT` / `env.LOG_LEVEL`.
- [ ] Keep `createApp({ logLevel?: string })` in `app.ts` unchanged — health tests import it
      directly and should not need a full env.

---

## 5. Acceptance criteria

1. `docker compose --env-file .env -f infra/docker-compose.yml up -d` starts both services;
   `docker compose -f infra/docker-compose.yml ps` shows both **healthy**.
2. `DATABASE_URL` actually connects (later proven by `SW-005` Prisma); for now Postgres accepts
   the configured user/db.
3. `env.ts` throws a descriptive error at import time for missing/invalid vars.
4. `env.test.ts` covers all cases above and passes.
5. All three `.env.example` files are committed; no real `.env` is committed.
6. `apps/server/.env.example` has valid `KEY=value` syntax with `#` comments.
7. `pnpm --filter @weave/server dev` still boots and uses `PORT` from `.env`.

---

## 6. Verification

```bash
cp .env.example .env
cp apps/server/.env.example apps/server/.env   # if missing
docker compose --env-file .env -f infra/docker-compose.yml up -d
docker compose --env-file .env -f infra/docker-compose.yml ps
docker compose --env-file .env -f infra/docker-compose.yml logs --tail=50

pnpm add --filter @weave/server zod
pnpm --filter @weave/server test
pnpm --filter @weave/server typecheck
pnpm --filter @weave/server lint
pnpm --filter @weave/server build
pnpm typecheck && pnpm lint && pnpm test && pnpm format:check

pnpm --filter @weave/server dev
curl http://localhost:3001/api/v1/health

docker compose --env-file .env -f infra/docker-compose.yml down
```

Optional manual proof of fail-fast:

```bash
PORT=abc pnpm --filter @weave/server dev   # should throw, not listen
```

---

## 7. Definition of done

- [ ] Files in section 4 created/updated, no extras.
- [ ] All verification commands pass.
- [ ] `git add -A && git commit -m "feat(SW-004): add env validation and local Docker infra"`.
- [ ] Merge `develop` → push.

### Gotchas

- `.env` files are ignored by root `.gitignore`; only `.env.example` is tracked.
- Docker Compose reads `${VAR}` from the file given by `--env-file` (root `.env` here), **not**
  automatically from `infra/.env`.
- Server runs on the host → use `localhost` in `DATABASE_URL`/`REDIS_URL`; container-to-container
  would use service names `postgres` / `redis`.
- Vitest sets `NODE_ENV=test` — include `"test"` in the enum.
- Keep ESM relative imports with `.js` extensions (`./common/config/env.js`).
- Don't add Prisma or `/health/ready` here — that is `SW-005`.
- Don't put real secrets in `.env.example`; use obvious placeholders.
