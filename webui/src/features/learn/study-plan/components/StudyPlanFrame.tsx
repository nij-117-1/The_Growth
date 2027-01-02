"use client";

/**
 * Study Plan frame: one title with an info button (its text opens under the title), and a mode switch
 * (Plan | Learning Tasks | How to Be 1%). Each mode keeps its own address, as Codes does.
 *
 * No session bar: the three modes do not use ToolSessions. Plan has its own tab row (?tool=) under the switch.
 */
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

export type StudyPlanMode = "plan" | "tasks" | "one-percent";

const MODES: readonly { id: StudyPlanMode; label: string; href: string }[] = [
  { id: "plan", label: "Plan", href: "/learn/roadmap" },
  { id: "tasks", label: "Learning Tasks", href: "/learn/tasks" },
  { id: "one-percent", label: "How to Be 1%", href: "/learn/how-to-be-1-percent" },
];

export function StudyPlanFrame({ mode, description, children }: { mode: StudyPlanMode; description: string; children: ReactNode }) {
  const [infoOpen, setInfoOpen] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-3">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Study Plan</h1>
          <button
            type="button"
            aria-label="About Study Plan"
            aria-expanded={infoOpen}
            aria-controls="study-plan-info"
            onClick={() => setInfoOpen((open) => !open)}
            className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:size-9"
          >
            <Info className="size-4" aria-hidden />
          </button>
          <nav aria-label="Study plan mode" className="flex flex-wrap gap-1 rounded-lg bg-muted/50 p-1">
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
        </div>
        {infoOpen && (
          <p id="study-plan-info" className="max-w-3xl pb-1 text-sm text-muted-foreground">
            {description}
          </p>
        )}
      </header>
      <div className="flex min-w-0 flex-col">{children}</div>
    </div>
  );
}
