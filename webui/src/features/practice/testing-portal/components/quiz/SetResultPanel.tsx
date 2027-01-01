// src/features/practice/testing-portal/components/quiz/SetResultPanel.tsx
/**
 * The result of a finished set: the score, the XP and why, the last result on the same subskill, and
 * what to do next. Nothing here is scored twice: it reads the saved result from the server.
 */
"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle, Trophy } from "lucide-react";
import type { McqFinished } from "../../types";

const NEXT: Record<McqFinished["band"], string> = {
  tried: "Practise the questions you missed, with a hint, then try again.",
  partly: "One more practice on this subskill, then a test.",
  good: "Take a test on this subskill next.",
};

export function SetResultPanel({
  finished,
  mode,
  hasSubskill,
  saving,
  onSaveAgain,
}: {
  finished: McqFinished;
  mode: "practice" | "test";
  hasSubskill: boolean;
  saving: boolean;
  onSaveAgain: () => void;
}) {
  const { percent, count, rightCount, late, helped, xpTotal, xpWork, xpBonus, previous, warnings, band } = finished;
  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <p className="flex items-center gap-2 text-base font-semibold">
          <Trophy className="h-5 w-5 text-primary" aria-hidden />
          {mode === "test" ? "Test finished" : "Set finished"}: {rightCount} of {count} right ({percent}%)
        </p>

        {late && (
          <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
            This test was handed in after the time ran out. It gives no XP and does not move the stage.
          </p>
        )}

        {!late && (
          <p className="text-sm">
            <span className="font-medium">+{xpTotal} XP</span>{" "}
            <span className="text-muted-foreground">
              ({xpWork} for finishing{xpBonus > 0 ? `, ${xpBonus} bonus for the result` : ""}
              {helped ? "; hints or retries lowered the bonus" : ""})
            </span>
          </p>
        )}

        {hasSubskill && (
          <p className="text-sm text-muted-foreground">
            {previous
              ? `Last time on this subskill: ${previous.percent}% at ${previous.stage}, ${previous.day}.`
              : "This is the first result on this subskill."}
          </p>
        )}

        {!late && <p className="text-sm">Next: {NEXT[band]}</p>}

        {warnings.length > 0 && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
            <p className="flex items-start gap-2 text-sm">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden />
              <span>{warnings.join(" ")}</span>
            </p>
            <Button type="button" variant="outline" size="sm" onClick={onSaveAgain} disabled={saving}>
              {saving ? "Saving…" : "Save again"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
