// src/features/practice/riddle/components/results/RiddleHistory.tsx
/**
 * Past riddles kept on this device. Each row shows its status and opens to the riddle,
 * the user's attempts, and the solution. Clearing the list takes two taps.
 */
"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { History, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { isRoundSolved, riddleTitle, roundStatus } from "../../lib/history";
import type { RiddleHistoryEntry } from "../../types";

const CONFIRM_WINDOW_MS = 4000;

interface RiddleHistoryProps {
  entries: RiddleHistoryEntry[];
  onClear: () => void;
}

export function RiddleHistory({ entries, onClear }: RiddleHistoryProps) {
  const [confirmingClear, setConfirmingClear] = useState(false);

  useEffect(() => {
    if (!confirmingClear) return;
    const timer = setTimeout(() => setConfirmingClear(false), CONFIRM_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [confirmingClear]);

  const handleClear = () => {
    if (!confirmingClear) {
      setConfirmingClear(true);
      return;
    }
    setConfirmingClear(false);
    onClear();
  };

  return (
    <Card>
      <CardContent className="space-y-3 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <History className="h-4 w-4 text-primary" aria-hidden />
            Past riddles ({entries.length})
          </p>
          <Button
            type="button"
            variant={confirmingClear ? "destructive" : "ghost"}
            size="sm"
            className="h-11 gap-1.5 sm:h-7"
            onClick={handleClear}
            aria-label={confirmingClear ? "Confirm clearing riddle history" : "Clear riddle history"}
          >
            <Trash2 className="h-4 w-4" />
            {confirmingClear ? "Tap again to clear" : "Clear history"}
          </Button>
        </div>

        <ul className="space-y-2">
          {entries.map((entry) => {
            const { round } = entry;
            const status = roundStatus(round);
            const solved = isRoundSolved(round);
            return (
              <li key={entry.id}>
                <details className="group rounded-lg border border-border bg-muted/30 text-sm">
                  <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center gap-2 px-3 py-2 [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0 flex-1 truncate font-medium">{riddleTitle(round.riddle.riddle_text)}</span>
                    <Badge
                      variant="outline"
                      className={cn(
                        solved && "border-emerald-500/40 text-emerald-600 dark:text-emerald-400",
                        !solved && round.gaveUp && "border-amber-500/40 text-amber-600 dark:text-amber-400",
                      )}
                    >
                      {status}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {round.attempts.length} {round.attempts.length === 1 ? "try" : "tries"}
                      {round.hints && round.hints.length > 0 && ` · ${round.hints.length} hint${round.hints.length === 1 ? "" : "s"}`}
                    </span>
                  </summary>

                  <div className="space-y-3 border-t border-border px-3 py-3">
                    <p className="text-xs text-muted-foreground">
                      {new Date(entry.savedAt).toLocaleString()}
                      {round.riddle.riddle_type && ` · ${round.riddle.riddle_type}`}
                    </p>
                    <MarkdownContent content={round.riddle.riddle_text} className="text-sm" />
                    {round.attempts.length > 0 && (
                      <ol className="list-inside list-decimal space-y-1 text-sm">
                        {round.attempts.map((attempt, index) => (
                          <li key={index} className="break-words">
                            {attempt.answer}
                            <span className="ml-2 text-xs text-muted-foreground">
                              {attempt.evaluation.is_correct ? "Correct" : "Not quite"}
                            </span>
                          </li>
                        ))}
                      </ol>
                    )}
                    <div className="space-y-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
                      <p className="text-sm font-semibold">Solution</p>
                      <MarkdownContent content={round.riddle.solution} className="text-sm" />
                    </div>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
