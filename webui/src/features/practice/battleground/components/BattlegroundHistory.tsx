// src/features/practice/battleground/components/BattlegroundHistory.tsx
/** Finished battles in this session: totals, the thing to practise, and the latest ones. */
"use client";

import { averageScorePercent } from "../lib/archive";
import { latestDrill } from "../lib/progress";
import type { BattleArchiveEntry } from "../types";
import { TwoTapButton } from "./TwoTapButton";

interface BattlegroundHistoryProps {
  entries: BattleArchiveEntry[];
  onClear: () => void;
}

export function BattlegroundHistory({ entries, onClear }: BattlegroundHistoryProps) {
  const overall = averageScorePercent(
    entries.flatMap((entry) => (entry.averageScore === null ? [] : [{ score: entry.averageScore / 100 }])),
  );
  const drill = latestDrill(entries);

  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-4">
      <h2 className="text-sm font-semibold">Past battles ({entries.length})</h2>
      <p className="text-sm text-muted-foreground">
        Average score{" "}
        <span className="text-2xl font-semibold tabular-nums text-foreground">
          {overall === null ? "—" : `${overall}%`}
        </span>
      </p>
      {drill && (
        <p className="rounded-lg bg-primary/10 p-3 text-sm">
          <span className="font-medium">Practise next: </span>
          {drill}
        </p>
      )}
      <ol className="space-y-3">
        {entries.slice(0, 10).map((entry) => (
          <li key={entry.id} className="space-y-1">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="min-w-0 break-words font-medium first-letter:uppercase">{entry.domain}</span>
              <span className="tabular-nums text-muted-foreground">
                {entry.averageScore === null ? "—" : `${entry.averageScore}%`}
              </span>
            </div>
            <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${entry.averageScore ?? 0}%` }} />
            </div>
            <p className="text-xs text-muted-foreground">
              <span className="capitalize">{entry.difficulty}</span> · {entry.roundsPlayed}{" "}
              {entry.roundsPlayed === 1 ? "round" : "rounds"} · {new Date(entry.endedAt).toLocaleDateString()}
            </p>
            <p className="break-words text-xs">{entry.outcome}</p>
          </li>
        ))}
      </ol>
      {entries.length > 10 && <p className="text-xs text-muted-foreground">Showing the latest 10.</p>}
      <TwoTapButton
        label="Clear history"
        armedLabel={`Tap again to clear all ${entries.length} past battles`}
        variant="ghost"
        onConfirm={onClear}
        className="h-auto min-h-11 whitespace-normal sm:h-auto lg:min-h-8"
      />
    </div>
  );
}
