import { afterEach, describe, expect, it, vi } from "vitest";
import { checkDatabaseHealth, disconnectDatabase, getPrisma } from "./prisma.js";

const globalForPrisma = globalThis as typeof globalThis & {
  __weavePrisma?: unknown;
};

describe("database singleton", () => {
  afterEach(() => {
    globalForPrisma.__weavePrisma = undefined;
    vi.restoreAllMocks();
  });

  it("executes SELECT 7 and returns true when database responds", async () => {
    const queryRaw = vi.fn().mockResolvedValueOnce([{ "?column?": 7 }]);
    globalForPrisma.__weavePrisma = {
      $queryRaw: queryRaw,
      $disconnect: vi.fn(),
    };

    const healthy = await checkDatabaseHealth();

    expect(healthy).toBe(true);
    expect(queryRaw).toHaveBeenCalledTimes(1);
    const firstCall = queryRaw.mock.calls[0];
    expect(firstCall?.[0]?.[0]).toBe("SELECT 7");
  });

  it("returns false when SELECT 7 fails", async () => {
    globalForPrisma.__weavePrisma = {
      $queryRaw: vi.fn().mockRejectedValueOnce(new Error("connection refused")),
      $disconnect: vi.fn(),
    };

    const healthy = await checkDatabaseHealth();

    expect(healthy).toBe(false);
  });

  it("disconnects and clears cached Prisma instance", async () => {
    const disconnect = vi.fn().mockResolvedValueOnce(undefined);
    globalForPrisma.__weavePrisma = {
      $queryRaw: vi.fn(),
      $disconnect: disconnect,
    };

    expect(getPrisma()).toBe(globalForPrisma.__weavePrisma);
    await disconnectDatabase();

    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(globalForPrisma.__weavePrisma).toBeUndefined();
  });
});
