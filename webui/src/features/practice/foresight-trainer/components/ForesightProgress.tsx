// src/features/practice/foresight-trainer/components/ForesightProgress.tsx
/**
 * Finished scenarios on this device: how many, the average overall score, and the most recent few.
 */
"use client";

import { BarChart3, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { averageOverall } from "../lib/progress";
import type { ForesightHistoryEntry } from "../types";

interface ForesightProgressProps {
  history: ForesightHistoryEntry[];
  onClear: () => void;
}

export function ForesightProgress({ history, onClear }: ForesightProgressProps) {
  if (history.length === 0) return null;

  const average = averageOverall(history);
  const recent = history.slice(0, 5);

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <BarChart3 className="h-4 w-4 text-primary" />
            Your progress
          </p>
          <Button type="button" variant="ghost" size="sm" className="h-9 gap-1.5 sm:h-7" onClick={onClear}>
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg bg-muted/50 p-3">
            <p className="text-xs text-muted-foreground">Scenarios finished</p>
            <p className="text-xl font-bold tabular-nums">{history.length}</p>
          </div>
          <div className="rounded-lg bg-muted/50 p-3">
            <p className="text-xs text-muted-foreground">Average score</p>
            <p className="text-xl font-bold tabular-nums">
              {average?.toFixed(1)}
              <span className="text-sm font-normal text-muted-foreground">/10</span>
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">Recent</p>
          <ul className="space-y-1.5 text-sm">
            {recent.map((entry) => (
              <li key={entry.scenarioId} className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate capitalize">{entry.title}</span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {entry.average.toFixed(1)}/10 · {entry.archetype}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
