/**
 * Your trail (one mark per puzzle), totals, a per-domain breakdown, and past rounds that can be reopened.
 * Reads only the rounds it is given.
 */
"use client";

import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { cn } from "@/lib/utils";
import { summariseHistory } from "../../lib/history";
import { OUTCOME_LABEL, outcomeOf, type Outcome } from "../../lib/progress";
import type { PuzzleRound } from "../../types";

const SHOWN = 8;
const TRAIL = 16;

const MARK: Record<Outcome, string> = {
  clean: "bg-success",
  solved: "border-2 border-success bg-success/30",
  revealed: "bg-muted-foreground",
  open: "border-2 border-dashed border-muted-foreground",
};

interface PuzzleHistoryProps {
  /** Newest first, without the open round. */
  past: readonly PuzzleRound[];
  current: PuzzleRound | null;
  disabled: boolean;
  onResume: (id: string) => void;
}

export function PuzzleHistory({ past, current, disabled, onResume }: PuzzleHistoryProps) {
  if (past.length === 0) return null;
  const all = current ? [current, ...past] : past;
  const stats = summariseHistory(all);
  const trail = all.slice(0, TRAIL).reverse();

  return (
    <section aria-label="Your progress" className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="text-sm font-semibold">Your trail</p>
        <ol className="flex flex-wrap gap-1" aria-label="Latest puzzles, oldest first">
          {trail.map((round) => (
            <li key={round.id} title={OUTCOME_LABEL[outcomeOf(round)]} className={cn("size-4 rounded", MARK[outcomeOf(round)])}>
              <span className="sr-only">{OUTCOME_LABEL[outcomeOf(round)]}</span>
            </li>
          ))}
        </ol>
        <ul className="flex flex-wrap gap-x-3 text-xs text-muted-foreground" aria-hidden>
          {(Object.keys(MARK) as Outcome[]).map((key) => (
            <li key={key} className="flex items-center gap-1">
              <span className={cn("size-3 rounded", MARK[key])} />
              {OUTCOME_LABEL[key]}
            </li>
          ))}
        </ul>
      </div>
    <Disclosure title={`Your puzzles · ${stats.solved} of ${stats.total} solved`}>
      <p className="text-xs capitalize text-muted-foreground">
        {stats.byDomain.map((item) => `${item.domain} ${item.solved}/${item.total}`).join(" · ")}
      </p>
      <ul className="space-y-2">
        {past.slice(0, SHOWN).map((round) => {
          const outcome = outcomeOf(round);
          const finished = outcome !== "open";
          const status = OUTCOME_LABEL[outcome];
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
                      className="h-11 sm:h-11 lg:h-9"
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
    </section>
  );
}
