/** Scan lenses: one tap starts a note line for that way of looking, and ticks once something is written. */
"use client";

import { Check, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { LENSES, type Lens } from "../lib/training";

interface LensBarProps {
  covered: readonly Lens[];
  disabled?: boolean;
  onPick: (lens: Lens) => void;
}

export function LensBar({ covered, disabled, onPick }: LensBarProps) {
  return (
    <div className="space-y-1.5">
      <p className="text-sm text-muted-foreground">Look again one way at a time. Each button starts a note line.</p>
      <div role="group" aria-label="Scan lenses" className="flex flex-wrap gap-1.5">
        {LENSES.map((lens) => {
          const done = covered.includes(lens);
          return (
            <button
              key={lens}
              type="button"
              disabled={disabled}
              onClick={() => onPick(lens)}
              className={cn(
                "flex min-h-11 items-center gap-1.5 rounded-md border px-2 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 sm:min-h-8",
                done ? "border-primary bg-primary/10 font-medium" : "border-dashed border-border hover:bg-muted"
              )}
            >
              {done ? <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden /> : <Plus className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />}
              {lens}
              {done ? <span className="sr-only">(noted)</span> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
