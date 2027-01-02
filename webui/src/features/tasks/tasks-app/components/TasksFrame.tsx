"use client";

/**
 * Tasks frame: one title with an info button (its text opens under the title), and a mode switch
 * (Tasks | Daily Schedule | Reminders | Counters). Each mode keeps its own address, as Codes does.
 *
 * Sits inside TasksWorkspace, under its breadcrumbs and beside its sidebar. The workspace keeps
 * the sidebar, so the frame adds no navigation of its own beyond the mode switch.
 *
 * No session bar: none of the four routes uses ToolSessions.
 */
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

export type TasksMode = "tasks" | "schedule" | "reminders" | "counters" | "promises";

const MODES: readonly { id: TasksMode; label: string; href: string }[] = [
  { id: "tasks", label: "Tasks", href: "/tasks" },
  { id: "schedule", label: "Daily Schedule", href: "/tasks/daily-schedule" },
  { id: "reminders", label: "Reminders", href: "/tasks/reminders" },
  { id: "counters", label: "Counters", href: "/tasks/counters" },
  { id: "promises", label: "Promises", href: "/tasks/promises" },
];

export function TasksFrame({ mode, description, children }: { mode: TasksMode; description: string; children: ReactNode }) {
  const [infoOpen, setInfoOpen] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-3">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Tasks</h1>
          <button
            type="button"
            aria-label="About Tasks"
            aria-expanded={infoOpen}
            aria-controls="tasks-info"
            onClick={() => setInfoOpen((open) => !open)}
            className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:size-9"
          >
            <Info className="size-4" aria-hidden />
          </button>
          <nav aria-label="Tasks mode" className="flex flex-wrap gap-1 rounded-lg bg-muted/50 p-1">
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
          <p id="tasks-info" className="max-w-3xl pb-1 text-sm text-muted-foreground">
            {description}
          </p>
        )}
      </header>
      <div className="flex min-w-0 flex-col">{children}</div>
    </div>
  );
}
