/** Last seven days of focus time, one bar per day. Server-rendered; the caller passes the totals. */
import type { WeekSummary } from "../lib/summary";

export function FocusWeek({ week }: { week: WeekSummary }) {
  const peak = Math.max(1, ...week.days.map((day) => day.minutes));
  const sessionWord = week.sessions === 1 ? "session" : "sessions";
  return (
    <section aria-labelledby="focus-week" className="space-y-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="focus-week" className="font-semibold">Last 7 days</h2>
        <p className="text-sm text-muted-foreground">
          {week.sessions > 0
            ? `${week.sessions} ${sessionWord} · ${week.minutes} min · ${week.wentWell} went well`
            : "No sessions yet this week. Your first one shows up here."}
        </p>
      </div>
      <ol aria-label="Minutes per day" className="grid grid-cols-7 items-end gap-2 text-xs text-muted-foreground">
        {week.days.map((day) => (
          <li key={day.key} className="flex min-w-0 flex-col items-center gap-1">
            <div className="flex h-20 w-full items-end" aria-hidden="true">
              <div
                className={`w-full rounded-t motion-safe:transition-[height] ${day.minutes > 0 ? "bg-primary" : "bg-muted"}`}
                style={{ height: `${day.minutes > 0 ? Math.max(8, Math.round((day.minutes / peak) * 100)) : 4}%` }}
              />
            </div>
            <span className="font-medium text-foreground">{day.weekday}</span>
            <span>{day.minutes} min</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
