// src/features/learning/motivation/components/MotivationHistory.tsx
/**
 * Collapsed history list under a result. Pick an entry to show it again, star an
 * entry to keep it, and clear the list with a confirm step. "Clear" keeps favourites;
 * clearing favourites too is a separate, named choice.
 */
"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ClearMode, HistoryEntry } from "../lib/history";

interface MotivationHistoryProps<T> {
  title: string;
  entries: HistoryEntry<T>[];
  summarise: (result: T) => string;
  onPick: (entry: HistoryEntry<T>) => void;
  onToggleFavourite: (id: string) => void;
  onClear: (mode: ClearMode) => void;
  disabled?: boolean;
}

function formatSaved(savedAt: string): string {
  const date = new Date(savedAt);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function MotivationHistory<T>({
  title,
  entries,
  summarise,
  onPick,
  onToggleFavourite,
  onClear,
  disabled = false,
}: MotivationHistoryProps<T>) {
  const [pendingClear, setPendingClear] = useState<ClearMode | null>(null);
  const confirmId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const favourites = entries.filter((entry) => entry.starred).length;
  const unstarred = entries.length - favourites;

  // Confirm step opens: focus Cancel (the safe choice) so the question is read out.
  useEffect(() => {
    if (pendingClear) cancelRef.current?.focus();
  }, [pendingClear]);

  function requestClear(mode: ClearMode) {
    setPendingClear(mode);
  }

  function confirmClear() {
    if (pendingClear) onClear(pendingClear);
    setPendingClear(null);
  }

  return (
    <details className="group rounded-lg border border-border bg-card">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-lg px-4 text-sm font-medium focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
        <span>{title}</span>
        <span className="text-xs font-normal text-muted-foreground">
          {entries.length} saved{favourites > 0 ? ` · ${favourites} favourite${favourites === 1 ? "" : "s"}` : ""}
        </span>
      </summary>

      <div className="space-y-3 border-t border-border p-3">
        {entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Each result you generate is kept here. The last 20 are saved, and any you star stay.
          </p>
        ) : (
          <ul className="space-y-1" aria-label={title}>
            {entries.map((entry) => (
              <li key={entry.id} className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onPick(entry)}
                  disabled={disabled}
                  className="flex min-h-11 min-w-0 flex-1 flex-col justify-center rounded-md px-2 py-1 text-left hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
                >
                  <span className="line-clamp-2 text-sm">{summarise(entry.result)}</span>
                  <time dateTime={entry.savedAt} className="text-xs text-muted-foreground">
                    {formatSaved(entry.savedAt)}
                  </time>
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-11 shrink-0 md:size-8 max-md:size-11"
                  aria-pressed={entry.starred}
                  aria-label="Favourite"
                  onClick={() => onToggleFavourite(entry.id)}
                  disabled={disabled}
                >
                  <Star className={cn("h-4 w-4", entry.starred && "fill-amber-400 text-amber-500")} aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        )}

        {entries.length > 0 &&
          (pendingClear ? (
            <div className="space-y-2 rounded-md border border-destructive/40 bg-destructive/5 p-3">
              <p id={confirmId} className="text-sm">
                {pendingClear === "all"
                  ? `Clear all ${entries.length} saved result${entries.length === 1 ? "" : "s"}, including ${favourites} favourite${favourites === 1 ? "" : "s"}? This cannot be undone.`
                  : `Clear ${unstarred} unstarred result${unstarred === 1 ? "" : "s"}? ${favourites} favourite${favourites === 1 ? " stays" : "s stay"}.`}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="h-11 sm:h-11 md:h-8 max-md:h-11"
                  onClick={confirmClear}
                  disabled={disabled}
                  aria-describedby={confirmId}
                >
                  Yes, clear
                </Button>
                <Button
                  ref={cancelRef}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-11 sm:h-11 md:h-8 max-md:h-11"
                  onClick={() => setPendingClear(null)}
                  aria-describedby={confirmId}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-11 sm:h-11 md:h-8 max-md:h-11"
                onClick={() => requestClear("unstarred")}
                disabled={disabled || unstarred === 0}
              >
                Clear history (keep favourites)
              </Button>
              {favourites > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-11 sm:h-11 text-destructive md:h-8 max-md:h-11"
                  onClick={() => requestClear("all")}
                  disabled={disabled}
                >
                  Clear all, including favourites
                </Button>
              )}
            </div>
          ))}
      </div>
    </details>
  );
}
