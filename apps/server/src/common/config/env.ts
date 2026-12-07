import { z } from "zod";

const isPostgresUrl = (value: string): boolean => /^postgres(?:ql)?:\/\//i.test(value);

const isValidOriginList = (value: string): boolean => {
  const entries = value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

  if (entries.length === 0) {
    return true;
  }

  return entries.every((entry) => {
    try {
      const parsed = new URL(entry);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  });
};

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535),
  DATABASE_URL: z.url().refine(isPostgresUrl, {
    message: "DATABASE_URL must be a postgres:// or postgresql:// URL",
  }),
  DATABASE_URL_UNPOOLED: z
    .url()
    .refine(isPostgresUrl, {
      message: "DATABASE_URL_UNPOOLED must be a postgres:// or postgresql:// URL",
    })
    .optional(),
  REDIS_URL: z.url().refine((value) => value.startsWith("redis://"), {
    message: "REDIS_URL must be a redis:// URL",
  }),
  JWT_SECRET: z.string().trim().min(32),
  ACCESS_TOKEN_TTL: z.string().min(1).default("15m"),
  REFRESH_TOKEN_TTL: z.string().min(1).default("7d"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  CORS_ORIGIN: z
    .string()
    .optional()
    .refine((value) => value === undefined || isValidOriginList(value), {
      message: "CORS_ORIGIN must be a comma-separated list of http(s):// URLs",
    }),
});

export type Env = z.infer<typeof envSchema>;

/** Pure, testable parser. Never calls process.exit. */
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

/** Validated once at import time so the server fails fast on bad config. */
export const env = parseEnv(process.env);
