// src/features/tools/nutrition/components/history/NutritionHistory.tsx
/**
 * Recent nutrition checks saved in this browser. Tap one to read it again. Clearing takes two taps.
 */
"use client";

import { useState } from "react";
import { History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HISTORY_LIMIT, type NutritionCheckEntry } from "../../lib/history";

interface NutritionHistoryProps {
  checks: NutritionCheckEntry[];
  onOpen: (id: string) => void;
  onClear: () => void;
  disabled?: boolean;
}

function whenLabel(savedAt: string): string {
  const date = new Date(savedAt);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

export function NutritionHistory({ checks, onOpen, onClear, disabled }: NutritionHistoryProps) {
  const [confirming, setConfirming] = useState(false);

  if (!checks.length) return null;

  return (
    <section aria-labelledby="nutrition-history-heading" className="space-y-3 rounded-lg border p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id="nutrition-history-heading" className="flex items-center gap-2 text-sm font-semibold">
          <History className="size-4 text-muted-foreground" aria-hidden />
          Recent checks
        </h2>
        {confirming ? (
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => {
                setConfirming(false);
                onClear();
              }}
            >
              Confirm clear
            </Button>
          </div>
        ) : (
          <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={() => setConfirming(true)}>
            Clear history
          </Button>
        )}
      </div>
      <p className="text-xs text-muted-foreground">Kept in this browser only. The last {HISTORY_LIMIT} checks are kept.</p>
      <ul className="divide-y rounded-md border">
        {checks.map((check) => (
          <li key={check.id}>
            <button
              type="button"
              onClick={() => onOpen(check.id)}
              disabled={disabled}
              className="flex min-h-11 w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
            >
              <span className="min-w-0">
                <span className="block truncate font-medium">{check.label}</span>
                <span className="block text-xs text-muted-foreground">{whenLabel(check.savedAt)}</span>
              </span>
              <span className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
                Score {check.score} / 5
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
