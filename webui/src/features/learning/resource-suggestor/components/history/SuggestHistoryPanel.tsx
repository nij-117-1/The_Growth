// src/features/learning/resource-suggestor/components/history/SuggestHistoryPanel.tsx
/**
 * Collapsible list of the last saved runs. Reopening an entry shows its result
 * again. Clearing needs a second tap that names how many runs will be removed.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { History } from "lucide-react";
import type { SuggestHistoryEntry } from "../../hooks/useSuggestHistory";
import { HISTORY_LIMIT } from "../../hooks/useSuggestHistory";
import { REFINEMENTS } from "../../lib/refinements";

interface SuggestHistoryPanelProps {
  entries: SuggestHistoryEntry[];
  activeId: string | null;
  onOpen: (entry: SuggestHistoryEntry) => void;
  onClear: () => void;
  disabled?: boolean;
}

function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function SuggestHistoryPanel({ entries, activeId, onOpen, onClear, disabled }: SuggestHistoryPanelProps) {
  const [confirmingClear, setConfirmingClear] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  // The Clear button unmounts when the confirm opens. Move focus to the safe choice (Cancel).
  useEffect(() => {
    if (confirmingClear) cancelRef.current?.focus();
  }, [confirmingClear]);

  return (
    <details className="group rounded-lg border border-border bg-card">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg [&::-webkit-details-marker]:hidden">
        <History className="h-4 w-4 text-primary" aria-hidden />
        History
        <span className="ml-auto text-xs font-normal text-muted-foreground">
          {entries.length} of {HISTORY_LIMIT}
        </span>
      </summary>

      <div className="space-y-2 border-t border-border p-3">
        {entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Runs you generate appear here, up to the last {HISTORY_LIMIT}. Stored in this browser only.
          </p>
        ) : (
          <>
            <ul className="space-y-1">
              {entries.map((entry) => {
                const refinementLabel = entry.refinement ? REFINEMENTS[entry.refinement].label : null;
                const isActive = entry.id === activeId;
                return (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => onOpen(entry)}
                      disabled={disabled}
                      aria-current={isActive ? "true" : undefined}
                      className="flex min-h-11 w-full flex-col items-start justify-center rounded-md px-2 py-1 text-left text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 aria-[current=true]:bg-primary/10"
                    >
                      <span className="line-clamp-1 font-medium">{entry.form.target_topic}</span>
                      <span className="text-xs text-muted-foreground">
                        {formatWhen(entry.savedAt)}
                        {refinementLabel ? ` · ${refinementLabel}` : ""}
                        {` · ${entry.result.recommended_resources.length} resources`}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {confirmingClear ? (
              <div className="flex flex-wrap items-center gap-2 pt-1 text-sm">
                <span>Remove all {entries.length} saved runs from this browser?</span>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="min-h-11 md:min-h-7 max-md:min-h-11"
                  onClick={() => {
                    setConfirmingClear(false);
                    onClear();
                  }}
                >
                  Yes, clear history
                </Button>
                <Button
                  ref={cancelRef}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-11 md:min-h-7 max-md:min-h-11"
                  onClick={() => setConfirmingClear(false)}
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="min-h-11 md:min-h-7 max-md:min-h-11"
                disabled={disabled}
                onClick={() => setConfirmingClear(true)}
              >
                Clear history
              </Button>
            )}
          </>
        )}
      </div>
    </details>
  );
}
