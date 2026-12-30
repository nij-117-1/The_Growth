// src/features/practice/riddle/components/results/RiddleHistory.tsx
/**
 * Past riddles kept on this device. Each row can be reopened;
 * unsolved riddles keep the solution hidden. Clearing the list takes two taps.
 */
"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Trash2 } from "lucide-react";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { cn } from "@/lib/utils";
import { isRoundSolved, riddleTitle, roundStatus } from "../../lib/history";
import type { RiddleHistoryEntry } from "../../types";

const CONFIRM_WINDOW_MS = 4000;

interface RiddleHistoryProps {
  entries: RiddleHistoryEntry[];
  disabled: boolean;
  onResume: (id: string) => void;
  onClear: () => void;
}

export function RiddleHistory({ entries, disabled, onResume, onClear }: RiddleHistoryProps) {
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
    <Disclosure defaultOpen className="bg-card" title={`Past riddles (${entries.length})`}>
      <ul className="space-y-2">
        {entries.map((entry) => {
          const { round } = entry;
          const status = roundStatus(round);
          const solved = status === "Solved";
          const finished = solved || isRoundSolved(round) || Boolean(round.gaveUp);
          return (
            <li key={entry.id}>
              <details className="rounded-lg border border-border bg-muted/30 text-sm">
                <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center gap-2 rounded-lg px-3 py-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                  <span className="line-clamp-2 min-w-0 basis-full break-words font-medium">{riddleTitle(round.riddle.riddle_text)}</span>
                  <Badge
                    variant="outline"
                    className={cn(
                      solved && "border-success/40 text-success",
                      !solved && round.gaveUp && "border-dashed text-muted-foreground",
                    )}
                  >
                    {status}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {round.attempts.length} {round.attempts.length === 1 ? "try" : "tries"}
                    {round.hints && round.hints.length > 0 && ` · ${round.hints.length} hint${round.hints.length === 1 ? "" : "s"}`}
                  </span>
                </summary>

                <div className="space-y-3 border-t border-border p-3">
                  <p className="text-xs text-muted-foreground">
                    {new Date(entry.savedAt).toLocaleString()}
                    {round.riddle.riddle_type && ` · ${round.riddle.riddle_type}`}
                  </p>
                  <MarkdownContent content={round.riddle.riddle_text} listen={false} className="text-sm" />
                  {finished && (
                    <div className="space-y-1.5 rounded-lg border border-success/20 bg-success/5 p-3">
                      <p className="text-sm font-semibold">Solution</p>
                      <MarkdownContent content={round.riddle.solution} listen={false} className="text-sm" />
                    </div>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 sm:h-11 lg:h-8"
                    disabled={disabled}
                    onClick={() => onResume(entry.id)}
                  >
                    {finished ? "Open again" : "Continue this riddle"}
                  </Button>
                </div>
              </details>
            </li>
          );
        })}
      </ul>
      <Button
        type="button"
        variant={confirmingClear ? "destructive" : "ghost"}
        className="h-11 gap-1.5 sm:h-11 lg:h-8"
        onClick={handleClear}
      >
        <Trash2 className="h-4 w-4" aria-hidden />
        {confirmingClear
          ? `Tap again to delete ${entries.length} ${entries.length === 1 ? "riddle" : "riddles"}`
          : "Clear history"}
      </Button>
    </Disclosure>
  );
}
