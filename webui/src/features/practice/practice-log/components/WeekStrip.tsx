// src/features/practice/practice-log/components/WeekStrip.tsx
/** This week at a glance: one cell per day (Monday first) with minutes practised, the weekly total against the target, and the streak. */
import { cn } from "@/lib/utils";
import type { WeekDay } from "../lib/week";
import type { PracticeInsights } from "../types";

const NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export function WeekStrip({ days, insights }: { days: WeekDay[]; insights: PracticeInsights }) {
  const week = insights.weeks[insights.weeks.length - 1];
  const target = insights.weeklyTargetMinutes;
  const streak = insights.currentStreakDays;
  return (
    <section aria-label="This week" className="rounded-xl border border-border bg-card p-3 text-card-foreground sm:p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-sm">
          <span className="text-lg font-semibold tabular-nums">{week.minutes}</span>
          <span className="text-muted-foreground">{target ? ` of ${target}` : ""} min this week</span>
        </p>
        <p className="text-sm tabular-nums text-muted-foreground">{streak > 0 ? `${streak} ${streak === 1 ? "day" : "days"} in a row` : "No streak yet"}</p>
      </div>
      <ol className="mt-3 grid grid-cols-7 gap-1.5">
        {days.map((d, i) => {
          const done = d.minutes > 0;
          return (
            <li
              key={d.day}
              aria-current={d.isToday ? "date" : undefined}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center rounded-lg border px-1 py-1.5 text-center",
                done ? "border-primary/40 bg-primary/10" : "border-border bg-background",
                d.isFuture && "border-dashed text-muted-foreground",
                d.isToday && "ring-2 ring-ring",
              )}
            >
              <span className="text-xs text-muted-foreground" aria-hidden>
                {NAMES[i]}
              </span>
              <span className="text-sm font-semibold tabular-nums" aria-hidden>
                {done ? d.minutes : "–"}
              </span>
              <span className="sr-only">
                {NAMES[i]} {d.isToday ? "(today) " : ""}
                {done ? `${d.minutes} min` : d.isFuture ? "not yet" : "no practice"}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
