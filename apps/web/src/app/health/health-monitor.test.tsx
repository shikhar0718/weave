import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HealthMonitor } from "./health-monitor";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("HealthMonitor", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("shows thriving state when backend responds ok and increments poke streak", async () => {
    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        jsonResponse({
          ok: true,
          service: "weave-server",
          timestamp: "2026-12-07T12:00:00.000Z",
        }),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<HealthMonitor />);

    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByRole("heading", { name: /weave is wide awake/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /poke the server/i }));
    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByText(/poke #1 acknowledged/i)).toBeInTheDocument();
  });

  it("shows flatline state on 500, increments defibrillation attempts, and celebrates revival", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ error: "down" }, 500))
      .mockResolvedValueOnce(jsonResponse({ error: "down" }, 500))
      .mockResolvedValueOnce(
        jsonResponse({
          ok: true,
          service: "weave-server",
          timestamp: "2026-12-07T12:01:00.000Z",
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    render(<HealthMonitor />);

    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByRole("heading", { name: /backend flatlined/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /attempt defibrillation/i }));
    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByText(/defibrillation attempt #1 delivered/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /attempt defibrillation/i }));
    await act(async () => {
      await Promise.resolve();
    });

    expect(
      screen.getByRole("heading", { name: /it's alive! pulse restored/i }),
    ).toBeInTheDocument();
  });

  it("ignores stale out-of-order auto-poll responses that resolve after a newer manual check", async () => {
    const slowPoll = deferred<Response>();
    const fastManual = deferred<Response>();

    const fetchMock = vi
      .fn()
      // 1) Initial mount probe: backend is down
      .mockResolvedValueOnce(jsonResponse({ error: "down" }, 500))
      // 2) 5s auto-poll starts while backend is still down, resolves slowly
      .mockImplementationOnce(() => slowPoll.promise)
      // 3) User clicks Attempt Defibrillation right after poll #2 starts; resolves fast with UP
      .mockImplementationOnce(() => fastManual.promise);

    vi.stubGlobal("fetch", fetchMock);

    render(<HealthMonitor />);

    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByRole("heading", { name: /backend flatlined/i })).toBeInTheDocument();

    // Advance 5s so auto-poll #2 starts (slowPoll still pending)
    await act(async () => {
      vi.advanceTimersByTime(5000);
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // User clicks Attempt Defibrillation (#3) while #2 is still in flight
    fireEvent.click(screen.getByRole("button", { name: /attempt defibrillation/i }));
    expect(fetchMock).toHaveBeenCalledTimes(3);

    // #3 finishes FIRST with UP
    await act(async () => {
      fastManual.resolve(
        jsonResponse({
          ok: true,
          service: "weave-server",
          timestamp: "2026-12-07T12:02:00.000Z",
        }),
      );
      await Promise.resolve();
    });
    expect(
      screen.getByRole("heading", { name: /it's alive! pulse restored/i }),
    ).toBeInTheDocument();

    // #2 (stale older auto-poll) finishes SECOND with 500 DOWN — must NOT overwrite newer UP state
    await act(async () => {
      slowPoll.resolve(jsonResponse({ error: "stale down" }, 500));
      await Promise.resolve();
    });

    expect(
      screen.getByRole("heading", { name: /it's alive! pulse restored/i }),
    ).toBeInTheDocument();
  });
});
