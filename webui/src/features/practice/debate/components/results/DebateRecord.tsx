// src/features/practice/debate/components/results/DebateRecord.tsx
/**
 * The user's record across judged debates: totals and the most recent verdicts.
 * Shown under the setup form, folded, and hidden until a debate has been judged.
 */
"use client";

import { Trophy } from "lucide-react";
import { SIDE_NAME } from "../../lib/options";
import type { DebateRecord as DebateRecordData, DebateRecordEntry } from "../../types";

function outcome({ winner, userSide }: DebateRecordEntry): string {
  if (winner === "tie") return "Draw";
  if (!userSide || userSide === "both") return `${SIDE_NAME[winner]} won`;
  return winner === userSide ? "You won" : "You lost";
}

export function DebateRecord({ record }: { record: DebateRecordData | null }) {
  if (!record || record.totals.judged === 0) return null;
  const { totals, entries } = record;

  return (
    <details className="rounded-xl border bg-card">
      <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-2 px-3 py-2 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        <Trophy className="h-4 w-4 text-primary" aria-hidden />
        Your record
        <span className="ml-auto text-xs font-normal tabular-nums text-muted-foreground">
          {totals.judged} judged · {totals.won} won · {totals.lost} lost
        </span>
      </summary>
      <ul className="divide-y border-t" aria-label="Recent verdicts">
        {entries.slice(0, 5).map((entry, index) => (
          <li key={`${entry.sessionId}-${index}`} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
            <span className="min-w-0 break-words">{entry.topic}</span>
            <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
              {outcome(entry)} · {entry.proScore}–{entry.conScore}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}
