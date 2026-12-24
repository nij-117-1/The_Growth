/**
 * Progress: a short debrief of this meeting's coach grades, and the grade history across meetings in
 * this saved session. Collapsed by default. Every figure is computed from grades the user already has.
 */
"use client";

import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { summarizeDebrief, type Trend } from "../../lib/debrief";
import type { EvaluateResponse, ProgressEntry } from "../../types";

const trendText: Record<Trend, string> = {
  improving: "Improving: your later replies scored higher than your earlier ones.",
  steady: "Steady: no clear change across this meeting.",
  slipping: "Slipping: your later replies scored lower. Look for the flaw the coach keeps repeating.",
};

interface DebriefPanelProps {
  grades: EvaluateResponse[];
  progress: ProgressEntry[];
  onClearProgress: () => void;
}

export function DebriefPanel({ grades, progress, onClearProgress }: DebriefPanelProps) {
  if (progress.length === 0 && grades.length === 0) return null;
  const debrief = summarizeDebrief(grades);
  const recent = progress.slice(-12);

  return (
    <Disclosure
      className="bg-card max-lg:[&>summary]:min-h-11"
      title={debrief.averageGrade ? `Progress · average ${debrief.averageGrade} this meeting` : "Progress"}
    >
      {debrief.reviews > 0 && (
        <p className="text-muted-foreground">
          {debrief.reviews} {debrief.reviews === 1 ? "review" : "reviews"} in this meeting.{" "}
          {debrief.trend ? trendText[debrief.trend] : "A trend appears after four."}
        </p>
      )}
      {recent.length > 0 && (
        <>
          <p className="text-xs font-medium">Recent grades, oldest first</p>
          <ol className="flex flex-wrap gap-1.5">
            {recent.map((entry, index) => {
              const date = new Date(entry.at).toLocaleDateString();
              return (
                <li
                  key={`${entry.at}-${index}`}
                  title={`${date}: grade ${entry.grade}, ${entry.status}`}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-border text-xs font-bold"
                >
                  {entry.grade}
                  <span className="sr-only">{`, ${date}: ${entry.status}`}</span>
                </li>
              );
            })}
          </ol>
          <Button type="button" variant="ghost" className="h-11 max-lg:h-11! gap-2 px-2 lg:h-9" onClick={onClearProgress}>
            <Trash2 className="h-4 w-4" aria-hidden />
            Clear history
          </Button>
        </>
      )}
    </Disclosure>
  );
}
