// src/features/practice/foresight-trainer/components/ForesightProgress.tsx
/**
 * Finished scenarios on this device: how many, the average overall score, and the most recent few.
 * Each one with a saved transcript opens in a dialog that shows the story, the scores, and the report.
 */
"use client";

import { useState } from "react";
import { BarChart3, Eye, Target, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { hitRate } from "../lib/forecast";
import { averageOverall } from "../lib/progress";
import type { ForesightHistoryEntry } from "../types";

interface ForesightProgressProps {
  history: ForesightHistoryEntry[];
  onClear: () => void;
  onPractiseFocus: (focus: string) => void;
}

export function ForesightProgress({ history, onClear, onPractiseFocus }: ForesightProgressProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  if (history.length === 0) return null;

  const average = averageOverall(history);
  const foreseen = hitRate(history);
  const recent = history.slice(0, 5);
  const opened = history.find((entry) => entry.scenarioId === openId) ?? null;

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <BarChart3 className="h-4 w-4 text-primary" />
            Your progress in this session
          </p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Clear finished scenarios"
            className="h-11 sm:h-11 gap-1.5 lg:h-7"
            onClick={onClear}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </Button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-sm">
          <div className="rounded-lg bg-muted/50 p-3">
            <p className="text-xs text-muted-foreground">Finished</p>
            <p className="text-xl font-bold tabular-nums">{history.length}</p>
          </div>
          <div className="rounded-lg bg-muted/50 p-3">
            <p className="text-xs text-muted-foreground">Average score</p>
            <p className="text-xl font-bold tabular-nums">
              {average?.toFixed(1)}
              <span className="text-sm font-normal text-muted-foreground">/10</span>
            </p>
          </div>
          <div className="rounded-lg bg-muted/50 p-3">
            <p className="text-xs text-muted-foreground">Seen coming</p>
            <p className="text-xl font-bold tabular-nums">
              {foreseen === null ? <span aria-label="No ticks yet">–</span> : `${foreseen}%`}
            </p>
          </div>
        </div>

        {history[0].focus && (
          <div className="space-y-2 rounded-lg border border-primary/20 bg-primary/5 p-3">
            <p className="text-xs font-semibold">Work on next</p>
            <MarkdownContent content={history[0].focus} layout="prose" size="compact" listen={false} />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-11 sm:h-11 gap-1.5 lg:h-8"
              onClick={() => onPractiseFocus(history[0].focus ?? "")}
            >
              <Target className="h-3.5 w-3.5" />
              Practise this
            </Button>
          </div>
        )}

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">Recent</p>
          <ul className="space-y-1.5 text-sm">
            {recent.map((entry) => (
              <li key={entry.scenarioId} className="flex min-h-11 flex-wrap items-center justify-between gap-x-2 gap-y-1 border-t border-border pt-1.5">
                <span className="min-w-0 basis-full truncate capitalize" title={entry.title}>
                  {entry.title}
                </span>
                <span className="flex w-full items-center justify-between gap-x-2 tabular-nums text-muted-foreground">
                  {entry.average.toFixed(1)}/10 · {entry.archetype}
                  {entry.transcript && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`View ${entry.title}`}
                      onClick={() => setOpenId(entry.scenarioId)}
                      className="h-11 sm:h-11 gap-1 px-2 lg:h-7"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View
                    </Button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </CardContent>

      <Dialog open={opened !== null} onOpenChange={(next) => !next && setOpenId(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto max-sm:max-h-[85dvh] sm:max-w-2xl">
          <DialogHeader className="max-sm:pr-8">
            <DialogTitle className="capitalize">{opened?.title}</DialogTitle>
            <DialogDescription>
              {opened ? `${opened.average.toFixed(1)}/10 overall · ${opened.archetype}` : ""}
            </DialogDescription>
          </DialogHeader>
          {opened?.transcript && <MarkdownContent content={opened.transcript} layout="cards" listen={false} />}
          {opened?.transcript && (
            <ResultActions filename={`foresight-${opened.title}`} getText={() => opened.transcript ?? ""} />
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
