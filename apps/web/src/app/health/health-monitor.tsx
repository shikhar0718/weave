"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { API_PREFIX, type HealthResponse } from "@weave/shared";
import {
  Activity,
  HeartCrack,
  HeartPulse,
  Pause,
  Play,
  RefreshCw,
  Sparkles,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type BackendStatus = "checking" | "up" | "down";

interface ProbeResult {
  status: "up" | "down";
  health: HealthResponse | null;
  latencyMs: number;
  checkedAt: string;
}

const POLL_INTERVAL_MS = 5000;
const PROBE_TIMEOUT_MS = 3500;

async function probeBackendHealth(externalSignal?: AbortSignal): Promise<ProbeResult> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener("abort", onExternalAbort, { once: true });

  const startedAt = performance.now();

  try {
    const response = await fetch(`${API_PREFIX}/health`, {
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
    });
    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
    const checkedAt = new Date().toLocaleTimeString();

    if (!response.ok) {
      return { status: "down", health: null, latencyMs, checkedAt };
    }

    const payload = (await response.json()) as Partial<HealthResponse>;
    if (payload.ok !== true || typeof payload.service !== "string") {
      return { status: "down", health: null, latencyMs, checkedAt };
    }

    return {
      status: "up",
      health: {
        ok: true,
        service: payload.service,
        timestamp:
          typeof payload.timestamp === "string" ? payload.timestamp : new Date().toISOString(),
      },
      latencyMs,
      checkedAt,
    };
  } catch {
    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
    return {
      status: "down",
      health: null,
      latencyMs,
      checkedAt: new Date().toLocaleTimeString(),
    };
  } finally {
    window.clearTimeout(timeoutId);
    externalSignal?.removeEventListener("abort", onExternalAbort);
  }
}

function getUpQuip(pokeCount: number, latencyMs: number | null, justRevived: boolean): string {
  if (justRevived) {
    return "Clear! Heartbeat restored — the backend just woke up from its nap.";
  }
  if (pokeCount === 0) {
    return `The loom is humming and every thread is intact (${latencyMs ?? "--"} ms).`;
  }
  if (pokeCount <= 2) {
    return `Poke #${pokeCount} acknowledged. Smooth sailing at ${latencyMs ?? "--"} ms.`;
  }
  if (pokeCount <= 5) {
    return `Poke #${pokeCount}. Still wide awake—go weave something great.`;
  }
  return `Poke #${pokeCount}. Certified caffeinated. You can stop poking the server now.`;
}

function getDownQuip(reviveCount: number): string {
  if (reviveCount === 0) {
    return "Looks like the backend stepped out for chai. The canvas waits quietly until it returns.";
  }
  if (reviveCount <= 2) {
    return `Defibrillation attempt #${reviveCount} delivered... still snoozing.`;
  }
  return `Attempt #${reviveCount} — still no pulse! Check if the backend service is awake.`;
}

export function HealthMonitor() {
  const [status, setStatus] = useState<BackendStatus>("checking");
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [pokeCount, setPokeCount] = useState(0);
  const [reviveCount, setReviveCount] = useState(0);
  const [justRevived, setJustRevived] = useState(false);
  const [autoPoll, setAutoPoll] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const prevStatusRef = useRef<BackendStatus>("checking");
  const latestRequestIdRef = useRef(0);
  const manualControllerRef = useRef<AbortController | null>(null);
  const isMountedRef = useRef(true);

  const applyProbeResult = useCallback((result: ProbeResult, source: "auto" | "manual") => {
    const previous = prevStatusRef.current;
    prevStatusRef.current = result.status;

    setStatus(result.status);
    setHealth(result.health);
    setLatencyMs(result.latencyMs);
    setCheckedAt(result.checkedAt);

    if (result.status === "up") {
      if (previous === "down") {
        setJustRevived(true);
        setReviveCount(0);
      } else if (source === "manual") {
        setJustRevived(false);
        setPokeCount((count) => count + 1);
      }
    } else {
      setJustRevived(false);
      if (source === "manual") {
        setReviveCount((count) => count + 1);
      }
    }
  }, []);

  const handleManualAction = useCallback(async () => {
    manualControllerRef.current?.abort();
    const controller = new AbortController();
    manualControllerRef.current = controller;
    const requestId = ++latestRequestIdRef.current;

    setIsRefreshing(true);
    try {
      const result = await probeBackendHealth(controller.signal);
      if (
        isMountedRef.current &&
        !controller.signal.aborted &&
        requestId === latestRequestIdRef.current
      ) {
        applyProbeResult(result, "manual");
      }
    } finally {
      if (isMountedRef.current && manualControllerRef.current === controller) {
        setIsRefreshing(false);
      }
    }
  }, [applyProbeResult]);

  useEffect(() => {
    isMountedRef.current = true;
    const controller = new AbortController();
    let cancelled = false;

    async function runCheck() {
      const requestId = ++latestRequestIdRef.current;
      const result = await probeBackendHealth(controller.signal);
      if (!cancelled && !controller.signal.aborted && requestId === latestRequestIdRef.current) {
        applyProbeResult(result, "auto");
      }
    }

    void runCheck();

    const intervalId = autoPoll
      ? window.setInterval(() => {
          void runCheck();
        }, POLL_INTERVAL_MS)
      : undefined;

    return () => {
      cancelled = true;
      isMountedRef.current = false;
      controller.abort();
      manualControllerRef.current?.abort();
      if (intervalId !== undefined) {
        window.clearInterval(intervalId);
      }
    };
  }, [autoPoll, applyProbeResult]);

  const isUp = status === "up";
  const isDown = status === "down";

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div
        className={cn(
          "relative overflow-hidden rounded-2xl border p-6 transition-colors duration-300 sm:p-8",
          isUp && "border-emerald-500/35 bg-emerald-500/4",
          isDown && "border-rose-500/35 bg-rose-500/4",
          status === "checking" && "border-border bg-card",
        )}
      >
        {/* Top status pill + auto-poll toggle */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <span
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium",
              isUp &&
                "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
              isDown && "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
              status === "checking" && "border-border bg-muted text-muted-foreground",
            )}
          >
            <span
              className={cn(
                "size-2 rounded-full",
                isUp && "animate-ping bg-emerald-500",
                isDown && "bg-rose-500",
                status === "checking" && "animate-pulse bg-amber-500",
              )}
            />
            {isUp && "PULSE DETECTED · BACKEND UP"}
            {isDown && "404 PULSE NOT FOUND · BACKEND DOWN"}
            {status === "checking" && "LISTENING FOR HEARTBEAT..."}
          </span>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setAutoPoll((enabled) => !enabled)}
            className="text-muted-foreground text-xs"
          >
            {autoPoll ? (
              <>
                <Pause aria-hidden /> Live 5s
              </>
            ) : (
              <>
                <Play aria-hidden /> Paused
              </>
            )}
          </Button>
        </div>

        {/* Animated ECG monitor */}
        <div className="border-border/60 bg-background/80 relative mb-6 overflow-hidden rounded-xl border px-4 py-5">
          <svg
            viewBox="0 0 360 80"
            className="h-20 w-full"
            role="img"
            aria-label={
              isUp
                ? "Active heartbeat waveform"
                : isDown
                  ? "Flatline waveform indicating backend is sleeping"
                  : "Scanning heartbeat waveform"
            }
          >
            <line
              x1="0"
              y1="40"
              x2="360"
              y2="40"
              stroke="currentColor"
              strokeWidth="1"
              className="text-border"
              strokeDasharray="4 4"
            />
            {isUp && (
              <path
                d="M 0 40 L 65 40 L 82 40 L 94 18 L 106 64 L 118 8 L 130 58 L 140 40 L 210 40 L 226 40 L 238 22 L 248 60 L 260 12 L 272 54 L 282 40 L 360 40"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-weave-ecg text-emerald-500"
              />
            )}
            {isDown && (
              <path
                d="M 0 40 L 360 40"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                className="text-rose-500/80"
              />
            )}
            {status === "checking" && (
              <path
                d="M 0 40 Q 90 32 180 40 T 360 40"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                className="animate-pulse text-amber-500"
              />
            )}
          </svg>

          {isDown && (
            <span className="text-rose-500/75 pointer-events-none absolute top-3 right-4 font-mono text-xs font-semibold tracking-widest uppercase">
              z z z ...
            </span>
          )}
          {isUp && (
            <span className="text-emerald-600/80 dark:text-emerald-400/80 pointer-events-none absolute top-3 right-4 font-mono text-xs font-semibold">
              {latencyMs !== null
                ? `${Math.max(60, Math.min(140, 96 - Math.floor(latencyMs / 8)))} BPM`
                : "72 BPM"}
            </span>
          )}
        </div>

        {/* Main Easter egg message & action */}
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <span
              className={cn(
                "mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-xl border",
                isUp && "border-emerald-500/30 bg-emerald-500/10 text-emerald-500",
                isDown && "border-rose-500/30 bg-rose-500/10 text-rose-500",
                status === "checking" && "border-border bg-muted text-muted-foreground",
              )}
            >
              {isUp && (justRevived ? <Sparkles aria-hidden /> : <HeartPulse aria-hidden />)}
              {isDown && <HeartCrack aria-hidden />}
              {status === "checking" && <Activity className="animate-pulse" aria-hidden />}
            </span>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">
                {isUp && (justRevived ? "It's alive! Pulse restored." : "Weave is wide awake.")}
                {isDown && "Backend flatlined."}
                {status === "checking" && "Checking backend pulse..."}
              </h1>
              <p className="text-muted-foreground mt-1 text-sm leading-relaxed">
                {isUp && getUpQuip(pokeCount, latencyMs, justRevived)}
                {isDown && getDownQuip(reviveCount)}
                {status === "checking" && "Sending a tiny ping across the loom."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {isUp && (
              <Button
                type="button"
                onClick={() => void handleManualAction()}
                disabled={isRefreshing}
              >
                <HeartPulse className={cn(isRefreshing && "animate-pulse")} aria-hidden />
                {isRefreshing ? "Poking..." : "Poke the Server"}
              </Button>
            )}
            {isDown && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => void handleManualAction()}
                disabled={isRefreshing}
              >
                <Zap className={cn(isRefreshing && "animate-pulse")} aria-hidden />
                {isRefreshing ? "Charging paddles..." : "Attempt Defibrillation"}
              </Button>
            )}
            {status === "checking" && (
              <Button type="button" variant="outline" disabled>
                <RefreshCw className="animate-spin" aria-hidden />
                Scanning...
              </Button>
            )}
          </div>
        </div>

        {/* Telemetry grid (safe metadata only) */}
        <dl className="border-border/60 mt-6 grid grid-cols-2 gap-3 border-t pt-5 text-xs sm:grid-cols-4">
          <div className="bg-background/60 rounded-lg border px-3 py-2.5">
            <dt className="text-muted-foreground">Status</dt>
            <dd className="mt-1 font-mono font-medium">
              {isUp ? "ONLINE" : isDown ? "SLEEPING" : "PROBING"}
            </dd>
          </div>
          <div className="bg-background/60 rounded-lg border px-3 py-2.5">
            <dt className="text-muted-foreground">Service</dt>
            <dd className="mt-1 font-mono font-medium">{health?.service ?? "weave-server"}</dd>
          </div>
          <div className="bg-background/60 rounded-lg border px-3 py-2.5">
            <dt className="text-muted-foreground">Latency</dt>
            <dd className="mt-1 font-mono font-medium">
              {isUp && latencyMs !== null ? `${latencyMs} ms` : "--"}
            </dd>
          </div>
          <div className="bg-background/60 rounded-lg border px-3 py-2.5">
            <dt className="text-muted-foreground">Last Check</dt>
            <dd className="mt-1 font-mono font-medium">{checkedAt ?? "--"}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
