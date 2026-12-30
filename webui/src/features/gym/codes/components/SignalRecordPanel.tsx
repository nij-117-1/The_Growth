/** The saved Signal Desk record: two rates, the latest sets and which codes slip through. */
import { CODE_KINDS, CODE_NAMES } from "../lib/ciphers";
import type { SignalRecord } from "../lib/signals";

const rate = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "none yet");

export function SignalRecordPanel({ record }: { record: SignalRecord }) {
  const sets = record.done.length;
  return (
    <section className="space-y-4 rounded-xl border bg-card p-4">
      <div className="space-y-1">
        <h2 className="font-semibold">{sets ? `Your record over ${sets === 200 ? "200 or more" : sets} ${sets === 1 ? "set" : "sets"}` : "Your record"}</h2>
        <p className="text-sm">
          {sets
            ? `Coded messages caught: ${rate(record.hits, record.hits + record.misses)}. Clean messages wrongly flagged: ${rate(record.falseAlarms, record.falseAlarms + record.cleared)}.`
            : "Mark your first set to see how many codes you catch and how often you raise a false alarm."}
        </p>
      </div>
      {record.recent && (
        <div className="space-y-1">
          <h3 className="text-sm font-medium">Latest sets, oldest first</h3>
          <ol className="flex h-24 items-end gap-1">
            {record.recent.map((set, i) => (
              <li key={i} className="flex h-full max-w-10 flex-1 flex-col items-center justify-end gap-1 text-xs tabular-nums">
                <span aria-hidden="true">{set.right}</span>
                <span aria-hidden="true" className="w-full rounded-sm bg-primary" style={{ height: `${(set.right / set.total) * 60}%` }} />
                <span aria-hidden="true" className="text-muted-foreground">L{set.level}</span>
                <span className="sr-only">{set.right} of {set.total} at level {set.level}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
      {record.kinds && (
        <div className="space-y-1">
          <h3 className="text-sm font-medium">Caught by code</h3>
          <ul className="text-sm">
            {CODE_KINDS.map((kind) => {
              const tally = record.kinds?.[kind];
              return tally ? (
                <li key={kind} className="flex justify-between gap-3 border-b py-1.5 last:border-b-0">
                  <span>{CODE_NAMES[kind]}</span>
                  <span className="tabular-nums text-muted-foreground">{tally.caught} of {tally.seen}</span>
                </li>
              ) : null;
            })}
          </ul>
        </div>
      )}
      <p className="text-xs text-muted-foreground">This record is not tied to a skill. It is shared across all your skills, because the signal practice is general.</p>
    </section>
  );
}
