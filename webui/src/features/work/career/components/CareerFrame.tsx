"use client";

/**
 * Career frame: one title with an info button (its text opens under the title), and a mode switch
 * (Job board | CV | Choose a skill). Each mode keeps its own address, as Codes does.
 *
 * No session bar: the Career pages do not use ToolSessions.
 */
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

export type CareerMode = "jobs" | "cv" | "choose";

const MODES: readonly { id: CareerMode; label: string; href: string }[] = [
  { id: "jobs", label: "Job board", href: "/work/career" },
  { id: "cv", label: "CV", href: "/work/career/cv" },
  { id: "choose", label: "Choose a skill", href: "/work/career/choose" },
];

export function CareerFrame({ mode, description, children }: { mode: CareerMode; description: string; children: ReactNode }) {
  const [infoOpen, setInfoOpen] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-3">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Career</h1>
          <button
            type="button"
            aria-label="About Career"
            aria-expanded={infoOpen}
            aria-controls="career-info"
            onClick={() => setInfoOpen((open) => !open)}
            className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:size-9"
          >
            <Info className="size-4" aria-hidden />
          </button>
          <nav aria-label="Career mode" className="flex flex-wrap gap-1 rounded-lg bg-muted/50 p-1">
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
          <p id="career-info" className="max-w-3xl pb-1 text-sm text-muted-foreground">
            {description}
          </p>
        )}
      </header>
      <div className="flex min-w-0 flex-col">{children}</div>
    </div>
  );
}
