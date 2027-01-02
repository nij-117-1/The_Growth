"use client";

/**
 * Listening frame: one title with an info button (its text opens under the title), and a mode switch
 * (Sounds and Script | Numbers by Ear | Overheard). Each mode keeps its own address, as Codes does.
 *
 * No session bar: none of the three listening modes uses ToolSessions.
 */
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

export type ListeningMode = "sounds" | "numbers" | "overheard";

const MODES: readonly { id: ListeningMode; label: string; href: string }[] = [
  { id: "sounds", label: "Sounds and Script", href: "/linguistic/sounds" },
  { id: "numbers", label: "Numbers by Ear", href: "/linguistic/numbers" },
  { id: "overheard", label: "Overheard", href: "/linguistic/overheard" },
];

export function ListeningFrame({
  mode,
  description,
  children,
}: {
  mode: ListeningMode;
  description: string;
  children: ReactNode;
}) {
  const [infoOpen, setInfoOpen] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-3">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Listening</h1>
          <button
            type="button"
            aria-label="About Listening"
            aria-expanded={infoOpen}
            aria-controls="listening-info"
            onClick={() => setInfoOpen((open) => !open)}
            className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:size-9"
          >
            <Info className="size-4" aria-hidden />
          </button>
          <nav aria-label="Listening mode" className="flex flex-wrap gap-1 rounded-lg bg-muted/50 p-1">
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
          <p id="listening-info" className="max-w-3xl pb-1 text-sm text-muted-foreground">
            {description}
          </p>
        )}
      </header>
      <div className="flex min-w-0 flex-col">{children}</div>
    </div>
  );
}
