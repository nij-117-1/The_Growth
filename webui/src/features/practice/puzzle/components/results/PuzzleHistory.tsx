// src/features/practice/puzzle/components/results/PuzzleHistory.tsx
/**
 * "Your puzzles": totals, a per-domain breakdown, and the most recent rounds.
 * Reads only the rounds it is given, so the browser remains the only store.
 */
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, CircleDashed, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import { isSolved, summariseHistory } from "../../lib/history";
import type { PuzzleRound } from "../../types";

const SHOWN = 8;

interface PuzzleHistoryProps {
  /** Newest first. Includes the current round. */
  rounds: readonly PuzzleRound[];
  currentId: string | null;
}

export function PuzzleHistory({ rounds, currentId }: PuzzleHistoryProps) {
  if (rounds.length === 0) return null;
  const stats = summariseHistory(rounds);
  const solveRate = stats.total ? Math.round((stats.solved / stats.total) * 100) : 0;

  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Your puzzles</h2>
          <p role="status" className="text-xs text-muted-foreground">
            {stats.solved} of {stats.total} solved ({solveRate}%)
            {stats.averageAttemptsToSolve !== null &&
              ` · ${stats.averageAttemptsToSolve.toFixed(1)} attempts on average`}
          </p>
        </div>

        {stats.byDomain.length > 0 && (
          <ul className="grid gap-2 sm:grid-cols-2" aria-label="Solved by cognitive domain">
            {stats.byDomain.map((item) => (
              <li
                key={item.domain}
                className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm"
              >
                <span className="capitalize">{item.domain}</span>
                <span className="text-xs text-muted-foreground">
                  {item.solved}/{item.total} solved
                </span>
              </li>
            ))}
          </ul>
        )}

        <ol className="space-y-1.5">
          {rounds.slice(0, SHOWN).map((round) => {
            const solved = isSolved(round);
            const attempts = round.attempts.length;
            return (
              <li
                key={round.id}
                className={cn(
                  "flex items-start gap-2 rounded-lg border px-3 py-2 text-sm",
                  solved ? "border-success/30 bg-success/10" : "border-border bg-muted/40",
                )}
              >
                {solved ? (
                  <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
                ) : (
                  <CircleDashed className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                )}
                <div className="min-w-0 flex-1">
                  <p className="break-words font-medium capitalize">
                    {round.settings.puzzle_type}
                    <span className="font-normal text-muted-foreground">
                      {" · "}
                      {round.settings.target_domain} · {round.settings.difficulty_level}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {solved ? (
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" aria-hidden />
                        Solved in {attempts} {attempts === 1 ? "attempt" : "attempts"}
                      </span>
                    ) : attempts > 0 ? (
                      `Not solved · ${attempts} ${attempts === 1 ? "attempt" : "attempts"}`
                    ) : (
                      "Not attempted"
                    )}
                    {round.hints.length > 0 && ` · ${round.hints.length} ${round.hints.length === 1 ? "hint" : "hints"}`}
                    {round.id === currentId && " · current"}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
        {rounds.length > SHOWN && (
          <p className="text-xs text-muted-foreground">
            Showing the latest {SHOWN} of {rounds.length} puzzles.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
