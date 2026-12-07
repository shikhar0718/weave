import { z } from "zod";

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535),
  DATABASE_URL: z.url().refine((value) => value.startsWith("postgres"), {
    message: "DATABASE_URL must be a postgres:// URL",
  }),
  DATABASE_URL_UNPOOLED: z
    .url()
    .refine((value) => value.startsWith("postgres"), {
      message: "DATABASE_URL_UNPOOLED must be a postgres:// URL",
    })
    .optional(),
  REDIS_URL: z.url().refine((value) => value.startsWith("redis://"), {
    message: "REDIS_URL must be a redis:// URL",
  }),
  JWT_SECRET: z.string().min(32),
  ACCESS_TOKEN_TTL: z.string().min(1).default("15m"),
  REFRESH_TOKEN_TTL: z.string().min(1).default("7d"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  CORS_ORIGIN: z.string().optional(),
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
