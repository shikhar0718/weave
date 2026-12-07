import { PrismaClient } from "@prisma/client";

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

/** Verify PostgreSQL connectivity with a lightweight SELECT 7 probe. */
export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await getPrisma().$queryRaw`SELECT 7`;
    return true;
  } catch {
    return false;
  }
}

/** Gracefully disconnect the PrismaClient if one was initialized. */
export async function disconnectDatabase(): Promise<void> {
  if (globalForPrisma.__weavePrisma) {
    await globalForPrisma.__weavePrisma.$disconnect();
    globalForPrisma.__weavePrisma = undefined;
  }
}
