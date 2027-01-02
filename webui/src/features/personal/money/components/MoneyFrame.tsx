"use client";

/**
 * Money frame: one title with an info button (its text opens under the title), and a mode switch
 * (Start | Practice month | Calculators | Budget). Each mode keeps its own address, as Codes does.
 *
 * No session bar: none of the money routes uses ToolSessions.
 */
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

export type MoneyMode = "start" | "practice" | "calculators" | "budget";

const MODES: readonly { id: MoneyMode; label: string; href: string }[] = [
  { id: "start", label: "Start", href: "/personal/money-first-step" },
  { id: "practice", label: "Practice month", href: "/money/practice" },
  { id: "calculators", label: "Calculators", href: "/personal/calculators" },
  { id: "budget", label: "Budget", href: "/personal/budget" },
];

export function MoneyFrame({ mode, description, children }: { mode: MoneyMode; description: string; children: ReactNode }) {
  const [infoOpen, setInfoOpen] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-3">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Money</h1>
          <button
            type="button"
            aria-label="About Money"
            aria-expanded={infoOpen}
            aria-controls="money-info"
            onClick={() => setInfoOpen((open) => !open)}
            className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:size-9"
          >
            <Info className="size-4" aria-hidden />
          </button>
          <nav aria-label="Money mode" className="flex flex-wrap gap-1 rounded-lg bg-muted/50 p-1">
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
          <p id="money-info" className="max-w-3xl pb-1 text-sm text-muted-foreground">
            {description}
          </p>
        )}
      </header>
      <div className="flex min-w-0 flex-col">{children}</div>
    </div>
  );
}
