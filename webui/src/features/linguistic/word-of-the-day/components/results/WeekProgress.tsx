/**
 * The last seven days as a row of cells: a filled cell is a day with a word. Counts only, with no
 * penalty for missed days. Renders nothing until the learner's date is known (not during server render).
 */
"use client";

import { Check } from "lucide-react";
import { useMemo } from "react";
import type { WotdResponse } from "../../types";
import { weekProgress } from "../../lib/progress";
import { cn } from "@/lib/utils";

export function WeekProgress({ words, today }: { words: WotdResponse[]; today: string | null }) {
  const view = useMemo(() => (today ? weekProgress(words, today) : null), [words, today]);
  if (!view) return null;

  return (
    <section aria-labelledby="wotd-week-heading" className="space-y-3 rounded-lg border bg-card p-3 sm:p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id="wotd-week-heading" className="text-sm font-semibold">
          Last 7 days
        </h2>
        <p className="text-sm text-muted-foreground">
          {view.daysLearned} of 7 days · {view.totalWords} {view.totalWords === 1 ? "word" : "words"} so far
        </p>
      </div>
      <ol className="grid grid-cols-7 gap-1.5 sm:gap-2" aria-label="Days with a word are marked">
        {view.days.map((day) => (
          <li key={day.date} className="flex flex-col items-center gap-1">
            <span className="sr-only">
              {`${day.weekday} ${day.dayOfMonth}: ${day.learned ? "word learned" : "no word"}${day.isToday ? " (today)" : ""}`}
            </span>
            <span aria-hidden className="text-xs text-muted-foreground">
              {day.weekday.slice(0, 2)}
            </span>
            <span
              aria-hidden
              className={cn(
                "flex size-8 items-center justify-center rounded-full border text-xs sm:size-9",
                day.learned ? "border-primary bg-primary text-primary-foreground" : "border-border bg-muted/40 text-muted-foreground",
                day.isToday && "ring-2 ring-ring ring-offset-2 ring-offset-card",
              )}
            >
              {day.learned ? <Check className="size-4" /> : day.dayOfMonth}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
