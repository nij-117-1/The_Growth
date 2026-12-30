import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { summarize } from "../lib/entries";
import { AREA_LABELS } from "../types";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the period counts sit in one panel beside effort by area,
// with the week before for comparison and one next action (today's list), instead of three tall cards that stretch.

export function ClassicSummary({ summary, weekBefore }: { summary: ReturnType<typeof summarize>; weekBefore: number }) {
  const most = Math.max(1, ...summary.areas.map((item) => item.count));
  const periods = [
    ["Today", summary.today],
    ["Last 7 days", summary.week],
    ["Last 30 days", summary.month],
  ] as const;
  return (
    <div className="grid items-start gap-4 lg:grid-cols-5">
      <section aria-labelledby="log-counts" className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5 lg:col-span-2">
        <h2 id="log-counts" className="font-semibold">
          How much you completed
        </h2>
        <dl className="grid grid-cols-3 gap-2">
          {periods.map(([label, count], index) => (
            <div key={label} className={index === 1 ? "rounded-lg bg-primary/10 p-3" : "rounded-lg border border-border p-3"}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-2xl font-bold tabular-nums tracking-tight">{count}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-muted-foreground">
          The 7 days before that: <span className="font-medium text-foreground tabular-nums">{weekBefore}</span> completed.
        </p>
        <Button asChild variant="outline" className="h-11 w-full sm:w-auto">
          <Link href="/dashboard">Open today&apos;s list</Link>
        </Button>
      </section>
      <section aria-labelledby="log-areas" className="rounded-xl border border-border bg-card p-4 sm:p-5 lg:col-span-3">
        <h2 id="log-areas" className="mb-3 font-semibold">
          Effort by area, last 30 days
        </h2>
        <ul className="space-y-2">
          {summary.areas.map(({ area, count }) => (
            <li key={area} className="grid grid-cols-[7rem_1fr_3rem] items-center gap-2 text-sm">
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
