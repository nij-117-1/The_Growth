// src/features/practice/battleground/components/BattlegroundHistory.tsx
/** Finished battles on this device: how many, the average score, and the most recent few. */
"use client";

import { History } from "lucide-react";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { averageScorePercent } from "../lib/archive";
import type { BattleArchiveEntry } from "../types";
import { TwoTapButton } from "./TwoTapButton";

interface BattlegroundHistoryProps {
  entries: BattleArchiveEntry[];
  onClear: () => void;
}

export function BattlegroundHistory({ entries, onClear }: BattlegroundHistoryProps) {
  if (entries.length === 0) return null;

  const scored = entries.filter((entry) => entry.averageScore !== null);
  const overall = averageScorePercent(scored.map((entry) => ({ score: (entry.averageScore ?? 0) / 100 })));

  return (
    <Disclosure
      title={
        <span className="flex items-center gap-1.5">
          <History className="h-4 w-4 text-primary" />
          Past battles ({entries.length})
        </span>
      }
    >
      <p className="text-xs text-muted-foreground">
        Finished on this device. Average score across them: {overall === null ? "—" : `${overall}%`}.
        {entries.length > 10 ? " Showing the latest 10." : ""}
      </p>
      <ol className="space-y-2">
        {entries.slice(0, 10).map((entry) => (
          <li key={entry.id} className="rounded-lg bg-muted/50 p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-medium capitalize">{entry.domain}</span>
              <span className="tabular-nums text-muted-foreground">
                {entry.averageScore === null ? "—" : `${entry.averageScore}%`}
              </span>
            </div>
            <p className="text-xs capitalize text-muted-foreground">
              {entry.difficulty} · {entry.roundsPlayed} {entry.roundsPlayed === 1 ? "round" : "rounds"} ·{" "}
              {new Date(entry.endedAt).toLocaleDateString()}
            </p>
            <p className="mt-1 break-words text-xs">{entry.outcome}</p>
          </li>
        ))}
      </ol>
      <div className="flex justify-end">
        <TwoTapButton
          label="Clear history"
          armedLabel={`Tap again to clear all ${entries.length} past battles`}
          variant="ghost"
          onConfirm={onClear}
        />
      </div>
    </Disclosure>
  );
}
