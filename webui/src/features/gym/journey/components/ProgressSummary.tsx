// src/features/gym/journey/components/ProgressSummary.tsx
/** Days practised this week, attempts per area, and first against latest. No scores. */
import { APP_INFO } from "../../catalog";
import { GYM_APPS } from "../../types";
import { beforeAndAfter, countByApp, formatDay, weekDays, WEEKDAYS, type WorkItem } from "../lib/progress";

function Side({ label, item }: { label: string; item: WorkItem }) {
  return (
    <div className="min-w-0 space-y-1 rounded-lg bg-muted/40 p-3">
      <h4 className="text-sm font-medium">
        {label} · {formatDay(item.day)}
      </h4>
      <p className="text-xs text-muted-foreground">{item.prompt}</p>
      <p className="max-h-64 overflow-y-auto text-sm break-words whitespace-pre-wrap" tabIndex={0}>
        {item.response}
      </p>
    </div>
  );
}

export function ProgressSummary({ items, today, extraDays = [] }: { items: WorkItem[]; today: string; extraDays?: string[] }) {
  const days = weekDays(today);
  const done = new Set([...items.map((item) => item.day), ...extraDays]);
  const counts = countByApp(items);
  const pairs = beforeAndAfter(items);
  const practised = days.filter((day) => done.has(day)).length;

  return (
    <section aria-labelledby="gym-progress" className="space-y-4 rounded-xl border bg-card p-4">
      <h2 id="gym-progress" className="text-lg font-semibold">Progress</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <p className="text-sm">
            You practised on <strong>{practised}</strong> {practised === 1 ? "day" : "days"} this week.
          </p>
          <ul className="grid max-w-sm grid-cols-7 gap-1">
            {days.map((day, index) => (
              <li
                key={day}
                className={`rounded-md border py-2 text-center text-xs ${done.has(day) ? "border-primary bg-primary font-semibold text-primary-foreground" : "text-muted-foreground"}`}
              >
                {WEEKDAYS[index]}
                <span aria-hidden="true" className="block">{done.has(day) ? "✓" : "·"}</span>
                <span className="sr-only">{done.has(day) ? ", practised" : ", no practice"}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-2">
          <p className="text-sm">Saved attempts</p>
          <dl className="grid grid-cols-4 gap-2 text-center">
            {GYM_APPS.map((app) => (
              <div key={app} className="rounded-lg bg-muted/40 p-2">
                <dt className="text-xs text-muted-foreground">{APP_INFO[app].title}</dt>
                <dd className="text-xl font-bold">{counts[app]}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="font-medium">Before and after</h3>
        {pairs.length === 0 && (
          <p className="text-sm text-muted-foreground">Do the same exercise twice to compare your first and latest attempt here.</p>
        )}
        {pairs.map(({ first, latest }) => (
          <details key={first.exerciseId} className="rounded-lg border px-3">
            <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">{first.title}</summary>
            <div className="grid gap-2 pb-3 md:grid-cols-2">
              <Side label="First" item={first} />
              <Side label="Latest" item={latest} />
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
