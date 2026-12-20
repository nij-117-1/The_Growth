// src/features/practice/executive-eq/components/results/DebriefPanel.tsx
/**
 * Debrief for the current simulation (from its coach grades), and the grade history across
 * simulations in this saved session. Every figure is computed from grades the user already has.
 */
"use client";

import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { summarizeDebrief, type Trend } from "../../lib/debrief";
import { statusImpacts, type EvaluateResponse, type ProgressEntry } from "../../types";

const trendText: Record<Trend, string> = {
  improving: "Improving: your later replies scored higher than your earlier ones.",
  steady: "Steady: no clear change across this simulation.",
  slipping: "Slipping: your later replies scored lower. Look for the flaw the coach keeps repeating.",
};

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border p-2 text-center">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-lg font-bold tabular-nums">{value}</dd>
    </div>
  );
}

interface DebriefPanelProps {
  grades: EvaluateResponse[];
  progress: ProgressEntry[];
  onClearProgress: () => void;
}

export function DebriefPanel({ grades, progress, onClearProgress }: DebriefPanelProps) {
  const debrief = summarizeDebrief(grades);
  const latest = grades[grades.length - 1]?.strategic_grade;
  const recent = progress.slice(-12);

  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-5">
        <h2 className="text-sm font-semibold">Debrief so far</h2>
        {debrief.reviews === 0 ? (
          <p className="text-sm text-muted-foreground">Coach feedback on a reply starts the debrief.</p>
        ) : (
          <div className="space-y-3 text-sm">
            <dl className="grid grid-cols-3 gap-3">
              <Stat label="Reviews" value={String(debrief.reviews)} />
              <Stat label="Average grade" value={debrief.averageGrade ?? "—"} />
              <Stat label="Latest grade" value={latest ?? "—"} />
            </dl>
            <ul className="space-y-1 text-muted-foreground">
              {statusImpacts.map((status) => (
                <li key={status} className="flex justify-between gap-2">
                  <span>{status}</span>
                  <span className="tabular-nums">{debrief.statusCounts[status]}</span>
                </li>
              ))}
            </ul>
            <p className="text-muted-foreground">
              {debrief.trend ? trendText[debrief.trend] : "A trend appears after four coach reviews."}
            </p>
          </div>
        )}

        <div className="space-y-3 border-t border-border pt-4">
          <h3 className="text-sm font-semibold">Across simulations</h3>
          {recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Each coach grade is saved here, so you can see progress across simulations in this saved session.
            </p>
          ) : (
            <>
              <ol className="flex flex-wrap gap-1.5" aria-label="Recent coach grades, oldest first">
                {recent.map((entry, index) => (
                  <li
                    key={`${entry.at}-${index}`}
                    title={`${new Date(entry.at).toLocaleDateString()}: grade ${entry.grade}, ${entry.status}`}
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-border text-xs font-bold tabular-nums"
                  >
                    {entry.grade}
                    <span className="sr-only">
                      {`, ${new Date(entry.at).toLocaleDateString()}: ${entry.status}`}
                    </span>
                  </li>
                ))}
              </ol>
              <Button
                type="button"
                variant="outline"
                className="h-11 w-full gap-2 sm:h-9 sm:w-auto"
                onClick={onClearProgress}
              >
                <Trash2 className="h-4 w-4" />
                Clear history
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
