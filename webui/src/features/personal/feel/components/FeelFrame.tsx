"use client";

/**
 * Feel frame (docs/v3.2 app.md): one title with an info button (its text opens under the title), and a mode
 * switch. Each mode keeps its own address. The header switch shows the four most used modes; Wait ten minutes
 * and Bounce back are reached from the start page only, so the frame names them in a heading instead.
 * "Stressed now" always stays one click away from every mode.
 */
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

export type FeelMode = "start" | "stress" | "pause" | "wait" | "bounce-back" | "check-in" | "patterns";

const SWITCH_MODES: readonly { id: FeelMode; label: string; href: string }[] = [
  { id: "stress", label: "Stressed now", href: "/personal/feel/stress" },
  { id: "pause", label: "Pause", href: "/personal/feel/pause" },
  { id: "check-in", label: "Check-in", href: "/personal/feel/check-in" },
  { id: "patterns", label: "Patterns", href: "/personal/feel/patterns" },
];

/** Modes that are not in the switch. The frame names them so the person knows where they are. */
const OFF_SWITCH_LABELS: Partial<Record<FeelMode, string>> = {
  wait: "Wait ten minutes",
  "bounce-back": "Bounce back",
};

export function FeelFrame({ mode, description, children }: { mode: FeelMode; description: string; children: ReactNode }) {
  const [infoOpen, setInfoOpen] = useState(false);
  const offSwitchLabel = OFF_SWITCH_LABELS[mode];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-3">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Feel</h1>
          <button
            type="button"
            aria-label="About Feel"
            aria-expanded={infoOpen}
            aria-controls="feel-info"
            onClick={() => setInfoOpen((open) => !open)}
            className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:size-9"
          >
            <Info className="size-4" aria-hidden />
          </button>
          <nav aria-label="Feel mode" className="flex flex-wrap gap-1 rounded-lg bg-muted/50 p-1">
            {SWITCH_MODES.map((item) => {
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
          <p id="feel-info" className="max-w-3xl pb-1 text-sm text-muted-foreground">
            {description}
          </p>
        )}
        {offSwitchLabel && <h2 className="pt-1 text-lg font-semibold">{offSwitchLabel}</h2>}
      </header>
      <div className="flex min-w-0 flex-col">{children}</div>
    </div>
  );
}
