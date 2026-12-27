import Link from "next/link";
import { Progress } from "@/components/ui/progress";
import type { score } from "../lib/xp";
import { AREA_LABELS, AREAS } from "../types";

/** The level and area stats on the Focus dashboard. `result` is null when the log could not be read. */
export function StatusWindow({ name, result }: { name: string; result: ReturnType<typeof score> | null }) {
  return (
    <section aria-labelledby="status-window" className="space-y-3 rounded-2xl border border-primary/40 bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 id="status-window" className="text-sm text-muted-foreground">Status</h2>
        <Link
          href="/organise/log"
          className="inline-flex min-h-11 items-center rounded-md text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          Open quest log
        </Link>
      </div>
      {result === null ? (
        <p role="alert" className="text-sm text-destructive">Your status could not be loaded. Nothing was changed.</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <div className="min-w-0 space-y-2">
            <p className="text-3xl font-bold tabular-nums">Level {result.level}</p>
            <p className="break-words text-sm text-muted-foreground">{name}</p>
            <Progress value={(result.into / result.needed) * 100} aria-label={`Progress to level ${result.level + 1}`} />
            <p className="text-sm text-muted-foreground tabular-nums">
              {result.into} of {result.needed} XP to the next level
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {AREAS.map((area) => (
              <div key={area} className="rounded-lg border border-border p-2">
                <dt className="text-xs text-muted-foreground">{AREA_LABELS[area]}</dt>
                <dd className="font-semibold tabular-nums">{result.areas[area]} XP</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  );
}
