// src/features/practice/debate/components/results/DebateRecord.tsx
/**
 * The user's record across judged debates: totals and the most recent verdicts.
 * Shown on the empty debate view, where the user starts a new debate.
 */
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Trophy } from "lucide-react";
import type { DebateRecord as DebateRecordData } from "../../types";

const WINNER_LABEL = { pro: "Pro won", con: "Con won", tie: "Tie" } as const;

export function DebateRecord({ record }: { record: DebateRecordData | null }) {
  if (!record) return null;

  const { totals, entries } = record;

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-primary" aria-hidden />
          <h2 className="text-sm font-semibold">Your record</h2>
        </div>

        {totals.judged === 0 ? (
          <p className="text-sm text-muted-foreground">
            Your judged debates and their verdicts will appear here.
          </p>
        ) : (
          <>
            <p className="text-sm tabular-nums text-muted-foreground">
              {totals.judged} judged · Pro {totals.proWins} · Con {totals.conWins} · Ties {totals.ties}
            </p>
            <ul className="divide-y rounded-md border" aria-label="Recent verdicts">
              {entries.slice(0, 5).map((entry) => (
                <li key={entry.sessionId} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                  <span className="min-w-0 truncate" title={entry.topic}>
                    {entry.topic}
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                    {WINNER_LABEL[entry.winner]} · {entry.proScore}–{entry.conScore}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}
