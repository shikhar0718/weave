import { PrismaClient } from "@prisma/client";

export interface DatabaseProbeClient {
  $queryRaw: (strings: TemplateStringsArray, ...values: unknown[]) => Promise<unknown>;
}

export interface DatabaseHealthOptions {
  client?: DatabaseProbeClient;
  timeoutMs?: number;
}

const DEFAULT_HEALTH_TIMEOUT_MS = 3000;

const globalForPrisma = globalThis as typeof globalThis & {
  __weavePrisma?: PrismaClient;
};

/**
 * Lazy singleton PrismaClient.
 * Avoids reading env or opening a DB connection on module import so DB-less
 * unit tests (e.g. createApp health checks) stay isolated.
 */
export function getPrisma(): PrismaClient {
  if (!globalForPrisma.__weavePrisma) {
    globalForPrisma.__weavePrisma = new PrismaClient();
  }
  return globalForPrisma.__weavePrisma;
}

/** Verify PostgreSQL connectivity with a bounded-timeout SELECT 7 probe. */
export async function checkDatabaseHealth(options: DatabaseHealthOptions = {}): Promise<boolean> {
  const client = options.client ?? getPrisma();
  const timeoutMs = options.timeoutMs ?? DEFAULT_HEALTH_TIMEOUT_MS;

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const queryPromise = client.$queryRaw`SELECT 7`;
  // Prevent late query errors from becoming unhandled rejections after timeout.
  queryPromise.catch(() => {});

  try {
    await Promise.race([
      queryPromise,
      new Promise<never>((_resolve, reject) => {
        timeoutId = setTimeout(() => {
          reject(new Error(`Database health check timed out after ${timeoutMs}ms`));
        }, timeoutMs);
      }),
    ]);
    return true;
  } catch {
    return false;
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}

/** Gracefully disconnect the PrismaClient if one was initialized. */
export async function disconnectDatabase(): Promise<void> {
  if (globalForPrisma.__weavePrisma) {
    await globalForPrisma.__weavePrisma.$disconnect();
    globalForPrisma.__weavePrisma = undefined;
  }
}
