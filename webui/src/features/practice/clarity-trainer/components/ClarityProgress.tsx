// src/features/practice/clarity-trainer/components/ClarityProgress.tsx
/**
 * Progress across scenarios in this session: how many attempts, the average score, the latest
 * score per scenario, and the filler words used most often.
 */
"use client";

import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Disclosure } from "@/features/practice/components/Disclosure";
import type { ClarityHistoryEntry } from "../types";
import { overallStats, topFillers } from "../lib/progress";

interface ClarityProgressProps {
  history: ClarityHistoryEntry[];
  onClear: () => void;
}

export function ClarityProgress({ history, onClear }: ClarityProgressProps) {
  if (history.length === 0) return null;

  const stats = overallStats(history);
  const fillers = topFillers(history);
  const recent = history.slice(0, 5);

  return (
    <Disclosure
      title={`Your progress: average ${stats.averageScore.toFixed(1)} / 10 over ${stats.attempts} attempt${stats.attempts === 1 ? "" : "s"}`}
    >
        <p className="text-sm text-muted-foreground tabular-nums">
          {stats.rounds} scenario{stats.rounds === 1 ? "" : "s"} · {stats.attempts} attempt
          {stats.attempts === 1 ? "" : "s"}
        </p>
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">Scores by scenario (newest first)</p>
          <ul className="space-y-1 text-sm">
            {recent.map((entry) => (
              <li key={entry.roundId} className="flex justify-between gap-2">
                <span className="min-w-0 truncate">{entry.title}</span>
                <span className="shrink-0 tabular-nums text-muted-foreground">{entry.scores.join(" → ")}</span>
              </li>
            ))}
          </ul>
        </div>
        {fillers.length > 0 && (
          <p className="text-sm">
            <span className="font-medium">Most used filler words:</span>{" "}
            {fillers.map((item) => `${item.word} (${item.count})`).join(", ")}
          </p>
        )}
        <Button type="button" variant="ghost" className="h-11 sm:h-11 gap-1.5 lg:h-8" onClick={onClear}>
          <Trash2 className="h-4 w-4" />
          Clear progress
        </Button>
    </Disclosure>
  );
}
