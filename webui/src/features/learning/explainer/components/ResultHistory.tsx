// src/features/learning/explainer/components/ResultHistory.tsx
/**
 * The saved results of one tool (see useResultHistory). Tap an entry to reopen its form and result.
 * Clearing the list needs a second tap within a few seconds, like the draft controls.
 */
"use client";

import { useEffect, useState } from "react";
import { History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RESULT_HISTORY_LIMIT } from "../hooks/useResultHistory";

const CONFIRM_WINDOW_MS = 4000;

export interface ResultHistoryListItem {
  id: string;
  label: string;
  savedAt: string;
}

interface ResultHistoryProps {
  entries: ResultHistoryListItem[];
  onOpen: (id: string) => void;
  onClear: () => void;
  /** Disable reopening and clearing while a run is in flight. */
  disabled?: boolean;
}

function formatSavedAt(savedAt: string): string {
  const date = new Date(savedAt);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function ResultHistory({ entries, onOpen, onClear, disabled = false }: ResultHistoryProps) {
  const [confirmingClear, setConfirmingClear] = useState(false);

  useEffect(() => {
    if (!confirmingClear) return;
    const timer = setTimeout(() => setConfirmingClear(false), CONFIRM_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [confirmingClear]);

  if (entries.length === 0) return null;

  function handleClearClick() {
    if (confirmingClear) {
      setConfirmingClear(false);
      onClear();
      return;
    }
    setConfirmingClear(true);
  }

  return (
    <section aria-labelledby="result-history-title" className="space-y-2 rounded-lg border bg-card p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 id="result-history-title" className="flex items-center gap-2 text-sm font-semibold">
          <History className="h-4 w-4 text-muted-foreground" aria-hidden />
          Past results
          <span className="font-normal text-muted-foreground">
            ({entries.length} of {RESULT_HISTORY_LIMIT})
          </span>
        </h2>
        <Button
          type="button"
          variant={confirmingClear ? "destructive" : "ghost"}
          size="sm"
          className="h-11 sm:h-11 md:h-8"
          disabled={disabled}
          onClick={handleClearClick}
        >
          {confirmingClear ? "Tap again to clear all" : "Clear history"}
        </Button>
      </div>

      <ul className="divide-y divide-border/60">
        {entries.map((entry) => (
          <li key={entry.id}>
            <button
              type="button"
              onClick={() => onOpen(entry.id)}
              disabled={disabled}
              className="flex min-h-11 w-full items-center justify-between gap-3 rounded-md px-2 py-2 text-left hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{entry.label}</span>
                <time dateTime={entry.savedAt} className="block text-xs text-muted-foreground">
                  {formatSavedAt(entry.savedAt)}
                </time>
              </span>
              <span className="shrink-0 text-xs font-medium text-primary">Open</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
