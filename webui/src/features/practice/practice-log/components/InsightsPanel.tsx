// src/features/practice/practice-log/components/InsightsPanel.tsx
/** Weekly minutes, sessions, streaks, the weekly target, and a gentle overload note. */
import { Flame, Target, TrendingUp } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { PracticeInsights } from "../types";

function Stat({ icon, label, value, sub }: { icon: ReactNode; label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 text-card-foreground max-sm:p-3">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span aria-hidden>{icon}</span>
        {label}
      </div>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {sub ? <p className="text-xs text-muted-foreground">{sub}</p> : null}
    </div>
  );
}

function days(n: number): string {
  return `${n} ${n === 1 ? "day" : "days"}`;
}

function shortDate(day: string): string {
  const [, m, d] = day.split("-");
  return `${Number(d)}/${Number(m)}`;
}

export function InsightsPanel({ insights, subjectName }: { insights: PracticeInsights; subjectName: string }) {
  const weeks = insights.weeks;
  const current = weeks[weeks.length - 1];
  const max = Math.max(1, ...weeks.map((w) => w.minutes), insights.weeklyTargetMinutes ?? 0);

  if (insights.totalSessions === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border p-8 text-center">
        <p className="font-medium">Nothing to show yet</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Once you log sessions for {subjectName}, you will see minutes per week, your practice-day streak, and progress against your weekly target here.
        </p>
      </div>
    );
  }

  const ratio = insights.targetRatio;
  return (
    <div className="space-y-6">
      {insights.overloadNote ? (
        <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm" role="note">
          <span className="font-medium">A gentle heads-up. </span>
          {insights.overloadNote}
        </p>
      ) : null}

      <div className="grid gap-3 max-sm:grid-cols-2 max-sm:gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={<TrendingUp className="size-4" />} label="This week" value={`${current.minutes} min`} sub={`${current.sessions} ${current.sessions === 1 ? "session" : "sessions"}`} />
        <Stat
          icon={<Target className="size-4" />}
          label="Weekly target"
          value={ratio === null ? "Not set" : `${Math.round(ratio * 100)}%`}
          sub={insights.weeklyTargetMinutes ? `of ${insights.weeklyTargetMinutes} min (hours per week in your subject profile)` : "Set hours per week in your subject profile"}
        />
        <Stat icon={<Flame className="size-4" />} label="Current streak" value={days(insights.currentStreakDays)} sub="Days in a row with a session" />
        <Stat icon={<Flame className="size-4" />} label="Longest streak" value={days(insights.longestStreakDays)} />
      </div>

      {ratio !== null ? (
        <div>
          <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="This week against your weekly target" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round(ratio * 100))}>
            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, ratio * 100)}%` }} />
          </div>
        </div>
      ) : null}

      <section aria-label="Minutes per week" className="rounded-xl border border-border bg-card p-4 text-card-foreground max-sm:p-3">
        <h2 className="text-base font-semibold">Minutes per week (last 8 weeks)</h2>
        <ul className="mt-4 flex h-44 items-end gap-2 max-sm:gap-1">
          {weeks.map((w, i) => {
            const isCurrent = i === weeks.length - 1;
            return (
              <li key={w.weekStart} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1" aria-label={`Week of ${w.weekStart}: ${w.minutes} minutes, ${w.sessions} sessions`}>
                <span className="text-xs tabular-nums">{w.minutes}</span>
                <div
                  className={cn("w-full rounded-t-md", isCurrent ? "bg-primary" : "bg-primary/40")}
                  style={{ height: `${Math.max(w.minutes > 0 ? 4 : 1, (w.minutes / max) * 100)}%` }}
                />
                <span className="text-[0.7rem] text-muted-foreground max-sm:text-[0.65rem]">{shortDate(w.weekStart)}</span>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-xs text-muted-foreground">Weeks start on Monday. The last bar is this week so far.</p>
      </section>

      <details className="rounded-xl border border-border">
        <summary className="flex min-h-11 cursor-pointer items-center rounded-xl px-4 text-sm font-medium focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
          Weekly numbers, including average effort
        </summary>
        <div className="overflow-x-auto border-t border-border">
        <table className="w-full text-sm">
          <caption className="sr-only">Sessions and average effort per week</caption>
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-3 py-2 max-sm:px-2 font-medium">Week of</th>
              <th scope="col" className="px-3 py-2 max-sm:px-2 font-medium">Minutes</th>
              <th scope="col" className="px-3 py-2 max-sm:px-2 font-medium">Sessions</th>
              <th scope="col" className="px-3 py-2 max-sm:px-2 font-medium">Avg effort</th>
            </tr>
          </thead>
          <tbody>
            {[...weeks].reverse().map((w) => (
              <tr key={w.weekStart} className="border-t border-border">
                <th scope="row" className="px-3 py-2 max-sm:px-2 text-left font-normal">{w.weekStart}</th>
                <td className="px-3 py-2 max-sm:px-2 tabular-nums">{w.minutes}</td>
                <td className="px-3 py-2 max-sm:px-2 tabular-nums">{w.sessions}</td>
                <td className="px-3 py-2 max-sm:px-2 tabular-nums">{w.avgEffort ?? "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </details>
    </div>
  );
}
