import { describe, expect, it, vi } from "vitest";
import { checkDatabaseHealth, disconnectDatabase } from "./prisma.js";

describe("database health boundary", () => {
  it("executes SELECT 7 and returns true when database responds", async () => {
    const queryRaw = vi.fn().mockResolvedValueOnce([{ "?column?": 7 }]);

    const healthy = await checkDatabaseHealth({
      client: { $queryRaw: queryRaw },
    });

    expect(healthy).toBe(true);
    const firstCall = queryRaw.mock.calls[0];
    expect(firstCall?.[0]?.[0]).toBe("SELECT 7");
  });

  it("returns false when query fails", async () => {
    const healthy = await checkDatabaseHealth({
      client: {
        $queryRaw: vi.fn().mockRejectedValueOnce(new Error("connection refused")),
      },
    });

    expect(healthy).toBe(false);
  });

  it("returns false promptly when database query hangs past timeoutMs", async () => {
    const neverResolves = vi.fn(() => new Promise<unknown>(() => {}));

    const startedAt = Date.now();
    const healthy = await checkDatabaseHealth({
      client: { $queryRaw: neverResolves },
      timeoutMs: 25,
    });
    const elapsedMs = Date.now() - startedAt;

    expect(healthy).toBe(false);
    expect(elapsedMs).toBeLessThan(200);
  });

  it("disconnects cleanly even when no database client was initialized", async () => {
    await expect(disconnectDatabase()).resolves.toBeUndefined();
  });
});
