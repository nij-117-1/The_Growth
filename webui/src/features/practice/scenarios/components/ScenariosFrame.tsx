"use client";

/**
 * Scenarios frame: one title with an info button (its text opens under the title), a mode switch
 * (Simulator | Foresight | Battleground), and, for the two modes that keep sessions, the session bar.
 * Each mode keeps its own address and its own sessions; the frame is shared, as Detective and Logic
 * Games are.
 *
 * The Simulator is server-loaded and does not use ToolSessions, so it gets no session bar. Foresight
 * and Battleground must sit inside <ToolSessions>, because the session bar reads its context.
 */
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Info } from "lucide-react";
import { SessionBar } from "@/features/sessions/components/session-bar";
import { cn } from "@/lib/utils";

export type ScenarioMode = "simulator" | "foresight" | "battleground";

const MODES: readonly { id: ScenarioMode; label: string; href: string }[] = [
  { id: "simulator", label: "Simulator", href: "/think/simulator" },
  { id: "foresight", label: "Foresight", href: "/think/foresight-trainer" },
  { id: "battleground", label: "Battleground", href: "/think/battleground" },
];

export function ScenariosFrame({ mode, description, children }: { mode: ScenarioMode; description: string; children: ReactNode }) {
  const [infoOpen, setInfoOpen] = useState(false);
  const hasSessions = mode !== "simulator";

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-3">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Scenarios</h1>
          <button
            type="button"
            aria-label="About Scenarios"
            aria-expanded={infoOpen}
            aria-controls="scenarios-info"
            onClick={() => setInfoOpen((open) => !open)}
            className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:size-9"
          >
            <Info className="size-4" aria-hidden />
          </button>
          <nav aria-label="Scenario mode" className="flex flex-wrap gap-1 rounded-lg bg-muted/50 p-1">
            {MODES.map((item) => {
              const current = item.id === mode;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium lg:min-h-9",
                    "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                    current ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          {hasSessions && (
            <div className="ml-auto flex min-w-0 items-center gap-2">
              <SessionBar inline />
            </div>
          )}
        </div>
        {infoOpen && (
          <p id="scenarios-info" className="max-w-3xl pb-1 text-sm text-muted-foreground">
            {description}
          </p>
        )}
      </header>
      <div className="flex min-w-0 flex-col">{children}</div>
    </div>
  );
}
