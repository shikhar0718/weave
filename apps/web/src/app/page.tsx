import { API_PREFIX } from "@weave/shared";
import { ArrowRight, MessageSquareText, PenTool, Sparkles } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

const features = [
  {
    icon: MessageSquareText,
    title: "Conversations that stay in context",
    description:
      "Channels, direct messages, and threads keep decisions where the team already talks.",
  },
  {
    icon: PenTool,
    title: "One canvas for every idea",
    description:
      "Sketch freely or map systems with structured diagrams on a shared, real-time whiteboard.",
  },
  {
    icon: Sparkles,
    title: "AI that sees the whole picture",
    description:
      "Summaries, diagrams, and action items grounded in the discussions and boards you link.",
  },
];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2.5">
            <span className="bg-linear-to-br from-orange-500 via-fuchsia-500 to-violet-600 flex size-8 items-center justify-center rounded-lg text-sm font-bold text-white">
              W
            </span>
            <span className="text-lg font-semibold tracking-tight">Weave</span>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-6">
        <section className="flex flex-col items-start gap-6 py-20 md:py-28">
          <span className="border-border bg-muted/50 text-muted-foreground inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium">
            Workspace · Canvas · Context
          </span>
          <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-balance md:text-6xl">
            Where conversations and ideas become one.
          </h1>
          <p className="text-muted-foreground max-w-2xl text-lg text-pretty">
            Weave brings team chat, a collaborative whiteboard, and context-aware AI into a single
            workspace — so nothing gets lost between the discussion and the diagram.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <a href="#features">
                Explore Weave <ArrowRight aria-hidden />
              </a>
            </Button>
            <Button asChild variant="outline" size="lg">
              <a href="#workflow">See how it works</a>
            </Button>
          </div>
        </section>

        <section id="features" className="grid gap-4 pb-20 md:grid-cols-3">
          {features.map(({ icon: Icon, title, description }) => (
            <article
              key={title}
              className="border-border bg-card hover:bg-accent/40 rounded-xl border p-6 transition-colors"
            >
              <span className="bg-primary/10 text-primary mb-4 inline-flex size-10 items-center justify-center rounded-lg">
                <Icon aria-hidden />
              </span>
              <h2 className="mb-2 text-base font-semibold">{title}</h2>
              <p className="text-muted-foreground text-sm text-pretty">{description}</p>
            </article>
          ))}
        </section>

        <section id="workflow" className="border-border bg-muted/30 mb-20 rounded-xl border p-8">
          <h2 className="mb-3 text-xl font-semibold">Built on one shared foundation</h2>
          <p className="text-muted-foreground max-w-3xl text-sm leading-relaxed">
            Messages, boards, and AI artifacts all live in the same workspace. The web app talks to
            the backend through a first-party REST proxy at{" "}
            <code className="font-mono">{API_PREFIX}</code>, while real-time updates ride on
            Socket.IO and Yjs.
          </p>
        </section>
      </main>

      <footer className="border-t">
        <div className="text-muted-foreground mx-auto flex w-full max-w-6xl flex-col gap-1 px-6 py-6 text-xs sm:flex-row sm:items-center sm:justify-between">
          <span>Weave — early work in progress.</span>
          <span>REST API · {API_PREFIX}</span>
        </div>
      </footer>
    </div>
  );
}
