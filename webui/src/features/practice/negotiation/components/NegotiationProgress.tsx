// src/features/practice/negotiation/components/NegotiationProgress.tsx
/**
 * Finished negotiations: how many, the average score, and the most recent few.
 */
"use client";

import { BarChart3, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { categoryTrends, type NegotiationItem } from "@/features/people/lib/model";
import { averageScore } from "../lib/progress";

interface NegotiationProgressProps {
  history: NegotiationItem[];
  onClear: () => void;
}

export function NegotiationProgress({ history, onClear }: NegotiationProgressProps) {
  if (history.length === 0) return null;

  const average = averageScore(history);
  const recent = history.slice(0, 5);

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <BarChart3 className="h-4 w-4 text-primary" />
            Your progress
          </p>
          <Button type="button" variant="ghost" size="sm" className="h-11 max-lg:h-11! gap-1.5 lg:h-7" onClick={onClear}>
            <Trash2 className="h-3.5 w-3.5" />
            Clear progress
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg bg-muted/50 p-3">
            <p className="text-xs text-muted-foreground">Negotiations</p>
            <p className="text-xl font-bold tabular-nums">{history.length}</p>
          </div>
          <div className="rounded-lg bg-muted/50 p-3">
            <p className="text-xs text-muted-foreground">Average score</p>
            <p className="text-xl font-bold tabular-nums">
              {average}
              <span className="text-sm font-normal text-muted-foreground">/100</span>
            </p>
          </div>
        </div>

        {categoryTrends(history).length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">First to latest, out of 10 (AI-judged)</p>
            <ul className="grid gap-x-4 text-sm sm:grid-cols-2">
              {categoryTrends(history).map((trend) => (
                <li key={trend.key} className="flex justify-between gap-2 capitalize">
                  {trend.label}
                  <span className="tabular-nums text-muted-foreground">{trend.from} → {trend.to}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">Recent</p>
          <ul className="space-y-1.5 text-sm">
            {recent.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate">{entry.title}</span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {entry.score}/100 · {entry.reviewCount} review{entry.reviewCount === 1 ? "" : "s"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
