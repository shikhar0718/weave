import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { HealthMonitor } from "./health-monitor";

export const metadata: Metadata = {
  title: "System Pulse — Weave",
  description: "Secret live heartbeat check for Weave.",
};

export default function HealthEasterEggPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="bg-linear-to-br from-orange-500 via-fuchsia-500 to-violet-600 flex size-8 items-center justify-center rounded-lg text-sm font-bold text-white">
              W
            </span>
            <span className="text-lg font-semibold tracking-tight">Weave</span>
          </Link>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/">
                <ArrowLeft aria-hidden />
                Back home
              </Link>
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-6 py-12">
        <HealthMonitor />
      </main>
    </div>
  );
}
