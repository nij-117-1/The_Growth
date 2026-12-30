// src/features/tools/reminders/components/TodaySummary.tsx

export interface NextAlert {
  /** Clock time, HH:mm. */
  clock: string;
  name: string;
}

interface TodaySummaryProps {
  /** False until the first browser render, so today's figures are never guessed on the server. */
  ready: boolean;
  done: number;
  skipped: number;
  /** The next alert still due today, or null when none is left today. */
  next: NextAlert | null;
}

/** What has happened today: answers to alerts, and when the next alert is due. */
export function TodaySummary({ ready, done, skipped, next }: TodaySummaryProps) {
  return (
    <section aria-labelledby="reminders-today" className="space-y-3 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <h2 id="reminders-today" className="font-semibold">
          Today
        </h2>
        <p className="text-xs text-muted-foreground">Done and skipped come from the buttons on each alert.</p>
      </div>
      <dl className="grid grid-cols-3 gap-3 text-center sm:text-left">
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">Done</dt>
          <dd className="text-2xl font-bold tabular-nums">{ready ? done : "–"}</dd>
        </div>
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">Skipped</dt>
          <dd className="text-2xl font-bold tabular-nums">{ready ? skipped : "–"}</dd>
        </div>
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">Next alert</dt>
          <dd className="text-2xl font-bold tabular-nums">{!ready ? "–" : next ? next.clock : "None"}</dd>
          {ready && next ? <p className="truncate text-xs text-muted-foreground">{next.name}</p> : null}
        </div>
      </dl>
    </section>
  );
}
