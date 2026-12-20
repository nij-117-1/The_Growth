// src/features/learning/conceptual-bridge/components/history/BridgeHistory.tsx
/**
 * Saved bridges (the last 20), listed by their two concepts. Choosing one reopens it.
 * Clearing the list uses a two-step confirm, because it cannot be undone.
 */
"use client";

import { useState } from "react";
import { History, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SavedBridge } from "../../types";
import { MAX_HISTORY } from "../../lib/history";

const DEPTH_LABEL: Record<SavedBridge["abstraction_depth"], string> = {
  surface: "Surface",
  structural: "Structural",
  systemic: "Systemic",
};

export function BridgeHistory({
  entries,
  onOpen,
  onClear,
  disabled = false,
}: {
  entries: SavedBridge[];
  onOpen: (entry: SavedBridge) => void;
  onClear: () => void;
  disabled?: boolean;
}) {
  const [confirming, setConfirming] = useState(false);

  if (entries.length === 0) return null;

  return (
    <details className="group rounded-lg border border-border bg-card">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2">
          <History className="h-4 w-4 text-primary" aria-hidden />
          Recent bridges ({entries.length} of {MAX_HISTORY})
        </span>
        <span className="text-xs text-muted-foreground group-open:hidden">Show</span>
        <span className="hidden text-xs text-muted-foreground group-open:inline">Hide</span>
      </summary>
      <div className="space-y-2 border-t border-border p-3">
        <ul className="space-y-1" aria-label="Saved bridges">
          {entries.map((entry) => (
            <li key={entry.id}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  setConfirming(false);
                  onOpen(entry);
                }}
                className="flex min-h-11 w-full flex-col items-start rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              >
                <span className="font-medium">
                  {entry.concept_a} ↔ {entry.concept_b}
                </span>
                <span className="text-xs text-muted-foreground">
                  {DEPTH_LABEL[entry.abstraction_depth]} · {new Date(entry.generated_at).toLocaleString()}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {confirming ? (
          <div className="flex flex-wrap items-center gap-2">
            <p className="w-full text-xs text-muted-foreground">This cannot be undone.</p>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="h-11 gap-1.5 sm:h-8"
              onClick={() => {
                setConfirming(false);
                onClear();
              }}
            >
              <Trash2 className="h-4 w-4" aria-hidden />
              Delete all {entries.length} saved bridges
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-8" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-11 gap-1.5 text-muted-foreground sm:h-8"
            onClick={() => setConfirming(true)}
          >
            <Trash2 className="h-4 w-4" aria-hidden />
            Clear history
          </Button>
        )}
      </div>
    </details>
  );
}
