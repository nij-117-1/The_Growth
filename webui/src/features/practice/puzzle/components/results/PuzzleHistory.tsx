/**
 * "Your puzzles": totals, a per-domain breakdown, and past rounds that can be reopened.
 * Reads only the rounds it is given.
 */
"use client";

import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { isSolved, summariseHistory } from "../../lib/history";
import type { PuzzleRound } from "../../types";

const SHOWN = 8;

interface PuzzleHistoryProps {
  /** Newest first, without the open round. */
  past: readonly PuzzleRound[];
  current: PuzzleRound | null;
  disabled: boolean;
  onResume: (id: string) => void;
}

export function PuzzleHistory({ past, current, disabled, onResume }: PuzzleHistoryProps) {
  if (past.length === 0) return null;
  const stats = summariseHistory(current ? [current, ...past] : past);

  return (
    <Disclosure title={`Your puzzles · ${stats.solved} of ${stats.total} solved`} defaultOpen={!current}>
      <p className="text-xs capitalize text-muted-foreground">
        {stats.byDomain.map((item) => `${item.domain} ${item.solved}/${item.total}`).join(" · ")}
      </p>
      <ul className="space-y-2">
        {past.slice(0, SHOWN).map((round) => {
          const solved = isSolved(round);
          const finished = solved || round.revealedSolution !== undefined;
          const status = solved ? "Solved" : finished ? "Solution revealed" : "Not solved";
          return (
            <li key={round.id}>
              <details className="rounded-lg border border-border bg-muted/30">
                <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-2 px-3 py-2">
                  <span className="min-w-0 flex-1 break-words font-medium capitalize">
                    {round.settings.field_of_interest || round.settings.puzzle_type}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    <span className="capitalize">
                      {round.settings.puzzle_type} · {round.settings.difficulty_level}
                    </span>{" "}
                    · {status}
                  </span>
                </summary>
                <div className="space-y-3 border-t border-border p-3">
                  <MarkdownContent content={round.puzzle.puzzle_text} listen={false} className="text-sm" />
                  {/* Very old rounds have no sealed solution and can no longer be checked. */}
                  {round.puzzle.sealed_solution && (
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 sm:h-11 lg:h-8"
                      disabled={disabled}
                      onClick={() => onResume(round.id)}
                    >
                      {finished ? "Open again" : "Continue this puzzle"}
                    </Button>
                  )}
                </div>
              </details>
            </li>
          );
        })}
      </ul>
      {past.length > SHOWN && (
        <p className="text-xs text-muted-foreground">
          Showing the latest {SHOWN} of {past.length} past puzzles.
        </p>
      )}
    </Disclosure>
  );
}
