import { describe, expect, it, vi } from "vitest";

// env.ts validates process.env at import time; seed valid values before loading it.
vi.hoisted(() => {
  process.env.NODE_ENV = "test";
  process.env.PORT = "3001";
  process.env.DATABASE_URL = "postgresql://weave:weave@localhost:5432/weave?schema=public";
  process.env.REDIS_URL = "redis://localhost:6379";
  process.env.JWT_SECRET = "local-development-secret-at-least-32-chars";
});

const { env, parseEnv } = await import("./env.js");

const validEnv = {
  PORT: "3001",
  DATABASE_URL: "postgresql://weave:weave@localhost:5432/weave?schema=public",
  REDIS_URL: "redis://localhost:6379",
  JWT_SECRET: "local-development-secret-at-least-32-chars",
};

describe("server env", () => {
  it("parses valid values and applies defaults", () => {
    const parsed = parseEnv(validEnv);

    expect(parsed.PORT).toBe(3001);
    expect(parsed.NODE_ENV).toBe("development");
    expect(parsed.LOG_LEVEL).toBe("info");
    expect(parsed.ACCESS_TOKEN_TTL).toBe("15m");
    expect(parsed.REFRESH_TOKEN_TTL).toBe("7d");
  });

  it("exports a validated process.env singleton", () => {
    expect(env.PORT).toBe(3001);
    expect(env.NODE_ENV).toBe("test");
  });

  it("rejects missing or invalid PORT", () => {
    expect(() => parseEnv({ ...validEnv, PORT: undefined })).toThrow(
      /Invalid environment variables/,
    );

    for (const port of ["abc", "0", "70000", ""]) {
      expect(() => parseEnv({ ...validEnv, PORT: port })).toThrow(/PORT/);
    }
  });

  it("rejects missing/invalid DATABASE_URL and REDIS_URL", () => {
    expect(() => parseEnv({ ...validEnv, DATABASE_URL: undefined })).toThrow(/DATABASE_URL/);
    expect(() => parseEnv({ ...validEnv, DATABASE_URL: "mysql://localhost/db" })).toThrow(
      /DATABASE_URL/,
    );
    expect(
      parseEnv({
        ...validEnv,
        DATABASE_URL_UNPOOLED: "postgresql://weave:weave@ep-demo.aws.neon.tech/neondb",
      }).DATABASE_URL_UNPOOLED,
    ).toBe("postgresql://weave:weave@ep-demo.aws.neon.tech/neondb");
    expect(() => parseEnv({ ...validEnv, DATABASE_URL_UNPOOLED: "mysql://localhost/db" })).toThrow(
      /DATABASE_URL_UNPOOLED/,
    );
    expect(() => parseEnv({ ...validEnv, REDIS_URL: undefined })).toThrow(/REDIS_URL/);
    expect(() => parseEnv({ ...validEnv, REDIS_URL: "http://localhost:6379" })).toThrow(
      /REDIS_URL/,
    );
  });

  it("requires a JWT_SECRET of at least 32 characters", () => {
    expect(() => parseEnv({ ...validEnv, JWT_SECRET: undefined })).toThrow(/JWT_SECRET/);
    expect(() => parseEnv({ ...validEnv, JWT_SECRET: "too-short" })).toThrow(/JWT_SECRET/);
  });

  it("rejects whitespace-only JWT_SECRET", () => {
    expect(() => parseEnv({ ...validEnv, JWT_SECRET: " ".repeat(32) })).toThrow(/JWT_SECRET/);
  });

  it("rejects deceptive postgresfoo:// database URLs", () => {
    expect(() =>
      parseEnv({ ...validEnv, DATABASE_URL: "postgresfoo://weave:weave@localhost:5432/weave" }),
    ).toThrow(/DATABASE_URL/);
    expect(() =>
      parseEnv({
        ...validEnv,
        DATABASE_URL_UNPOOLED: "postgresfoo://weave:weave@localhost:5432/weave",
      }),
    ).toThrow(/DATABASE_URL_UNPOOLED/);
  });

  it("validates comma-separated CORS_ORIGIN URLs when provided", () => {
    expect(
      parseEnv({ ...validEnv, CORS_ORIGIN: "https://weave.app, http://localhost:3000" })
        .CORS_ORIGIN,
    ).toBe("https://weave.app, http://localhost:3000");

    expect(() => parseEnv({ ...validEnv, CORS_ORIGIN: "not-a-valid-origin" })).toThrow(
      /CORS_ORIGIN/,
    );
  });

  it("rejects an invalid NODE_ENV", () => {
    expect(() => parseEnv({ ...validEnv, NODE_ENV: "staging" })).toThrow(/NODE_ENV/);
  });

  it("does not mutate the source object", () => {
    const source = { ...validEnv };
    parseEnv(source);
    expect(source).toEqual(validEnv);
  });
});
