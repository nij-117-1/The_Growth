// src/features/promise-land/components/ProgressStrip.tsx
/** Three counts above the list: open, due or overdue, and done this week. Plain text, no chart. */
import type { PromiseProgress } from "../lib/progress";

export function ProgressStrip({ progress }: { progress: PromiseProgress }) {
  return (
    <section aria-label="Your progress" className="grid grid-cols-3 gap-2">
      <Stat label="Open" value={progress.open} />
      <Stat
        label="Due or overdue"
        value={progress.dueOrOverdue}
        detail={progress.overdue > 0 ? `${progress.overdue} overdue` : undefined}
      />
      <Stat label="Done this week" value={progress.doneThisWeek} />
    </section>
  );
}

function Stat({ label, value, detail }: { label: string; value: number; detail?: string }) {
  return (
    <dl className="min-w-0 rounded-xl border border-border bg-card px-3 py-2">
      <dt className="truncate text-xs text-muted-foreground">{label}</dt>
      <dd className="text-xl font-semibold tabular-nums">{value}</dd>
      {detail ? <dd className="text-xs font-medium text-destructive">{detail}</dd> : null}
    </dl>
  );
}
