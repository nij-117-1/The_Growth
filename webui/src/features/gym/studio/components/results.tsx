"use client";
/** Keeps drill results on screen and saves each one. A failed save never stops the drill. */
import { useState } from "react";
import { logStudioAction, type StudioResult } from "../actions";
import { rowsFor, weekTrend, type StudioRow } from "../lib/results";

export interface History {
  /** Null when the saved results could not be read. */
  rows: StudioRow[] | null;
  today: string;
}

export function useResults({ rows, today }: History) {
  const [added, setAdded] = useState<StudioRow[]>([]);
  const [failed, setFailed] = useState(false);
  const save = (result: StudioResult) => {
    setAdded((old) => [...old, { ...result, day: today }]);
    logStudioAction(result)
      .then(({ ok }) => setFailed(!ok))
      .catch(() => setFailed(true));
  };
  return { rows: [...(rows ?? []), ...added], today, save, failed, unread: rows === null };
}

export function ProgressNote({ results, prefix, empty }: { results: ReturnType<typeof useResults>; prefix: string; empty: string }) {
  const { now, before } = weekTrend(rowsFor(results.rows, prefix), results.today);
  return (
    <div className="space-y-1 text-sm">
      <p className="text-muted-foreground">
        {results.unread
          ? "Your earlier results could not be loaded."
          : now === null
            ? before === null
              ? empty
              : `Nothing yet this week. The week before: ${before}%.`
            : `Last 7 days: ${now}%.${before === null ? "" : ` The 7 days before: ${before}%.`}`}
      </p>
      {results.failed && (
        <p role="alert" className="text-destructive">
          Your last result was not saved. You can keep practising.
        </p>
      )}
    </div>
  );
}
