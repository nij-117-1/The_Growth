import type { summarize } from "../lib/entries";
import { AREA_LABELS } from "../types";

export function ClassicSummary({ summary }: { summary: ReturnType<typeof summarize> }) {
  const most = Math.max(1, ...summary.areas.map((item) => item.count));
  const periods = [
    ["Today", summary.today],
    ["Last 7 days", summary.week],
    ["Last 30 days", summary.month],
  ] as const;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <dl className="grid grid-cols-3 gap-2 sm:gap-3">
        {periods.map(([label, count]) => (
          <div key={label} className="rounded-xl border border-border bg-card p-3 sm:p-4">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="text-2xl font-bold tracking-tight">{count}</dd>
          </div>
        ))}
      </dl>
      <section aria-labelledby="log-areas" className="rounded-xl border border-border bg-card p-4">
        <h2 id="log-areas" className="mb-2 font-semibold">
          Effort by area, last 30 days
        </h2>
        <ul className="space-y-2">
          {summary.areas.map(({ area, count }) => (
            <li key={area} className="grid grid-cols-[6rem_1fr_3rem] items-center gap-2 text-sm">
              <span>{AREA_LABELS[area]}</span>
              <span className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <span className="block h-full rounded-full bg-primary" style={{ width: `${(count / most) * 100}%` }} />
              </span>
              <span className="text-right tabular-nums">{count}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
