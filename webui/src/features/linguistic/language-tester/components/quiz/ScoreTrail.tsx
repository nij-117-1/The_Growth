/** Recent scores for this test, kept in this browser. Clearing needs a second tap, like the draft controls. */
"use client";

import { useEffect, useState } from "react";
import { History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SCORE_HISTORY_LIMIT, type ScoreEntry } from "../../lib/scores";

const CONFIRM_WINDOW_MS = 4000;

function formatDate(savedAt: string): string {
  const date = new Date(savedAt);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString(undefined, { dateStyle: "medium" });
}

interface ScoreTrailProps {
  entries: ScoreEntry[];
  onClear: () => void;
}

export function ScoreTrail({ entries, onClear }: ScoreTrailProps) {
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!confirming) return;
    const timer = setTimeout(() => setConfirming(false), CONFIRM_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [confirming]);

  if (entries.length === 0) return null;

  return (
    <details className="rounded-lg border border-border bg-card px-3 sm:px-4">
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <History className="h-4 w-4 text-muted-foreground" aria-hidden />
        Past scores
        <span className="font-normal text-muted-foreground">
          ({entries.length} {entries.length === 1 ? "test" : "tests"}, last {SCORE_HISTORY_LIMIT})
        </span>
      </summary>
      <div className="space-y-2 pb-3">
        <ul className="divide-y divide-border/60">
          {entries.map((entry) => {
            const percent = Math.round((entry.score / entry.total) * 100);
            return (
              <li key={entry.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 text-sm">
                <span className="w-10 font-medium">{entry.level}</span>
                <span className="font-medium tabular-nums">
                  {entry.score} of {entry.total}
                </span>
                <span aria-hidden className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full rounded-full bg-primary motion-safe:transition-[width]" style={{ width: `${percent}%` }} />
                </span>
                <time dateTime={entry.savedAt} className="ml-auto text-xs text-muted-foreground">
                  {formatDate(entry.savedAt)}
                </time>
              </li>
            );
          })}
        </ul>
        <div className="flex justify-end">
          <Button
            type="button"
            size="sm"
            variant={confirming ? "destructive" : "ghost"}
            className="h-11 sm:h-9"
            onClick={() => {
              if (confirming) {
                setConfirming(false);
                onClear();
              } else {
                setConfirming(true);
              }
            }}
          >
            {confirming ? "Tap again to clear all scores" : "Clear scores"}
          </Button>
        </div>
      </div>
    </details>
  );
}
