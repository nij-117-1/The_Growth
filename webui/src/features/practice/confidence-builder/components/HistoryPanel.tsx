// History tab: a summary of practice and one row per finished task, newest first. Ported from the RN HistoryPanel.
import { HeartHandshake, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { focusOptions } from "../options";
import type { ConfidenceEntry, ConfidenceSummary } from "../types";

export function HistoryPanel({ entries, summary }: { entries: ConfidenceEntry[]; summary: ConfidenceSummary }) {
  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-8 text-center">
        <HeartHandshake className="size-8 text-muted-foreground" />
        <p className="font-medium">No tasks finished yet</p>
        <p className="text-sm text-muted-foreground">Finish a task and it appears here with your before and after ratings.</p>
      </div>
    );
  }

  const gain =
    summary.averageGain === null
      ? "Not enough yet"
      : `${summary.averageGain > 0 ? "+" : ""}${summary.averageGain.toFixed(1)} on average`;

  return (
    <div className="flex flex-col gap-3">
      <Card>
        <CardHeader>
          <CardTitle>Your progress</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex gap-6">
            <Stat label="Tasks finished" value={String(summary.count)} />
            <Stat label="Days practised" value={String(summary.daysPracticed)} />
          </div>
          <div className="flex items-center gap-2 text-sm">
            <TrendingUp className="size-4 text-primary" />
            Confidence change: {gain}
          </div>
        </CardContent>
      </Card>

      {[...entries].reverse().map((entry) => (
        <EntryRow key={entry.id} entry={entry} />
      ))}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-1 flex-col gap-1">
      <span className="text-2xl font-semibold">{value}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

function EntryRow({ entry }: { entry: ConfidenceEntry }) {
  const focus = focusOptions.find((option) => option.value === entry.focus)?.label ?? entry.focus;
  const date = new Date(entry.completedAt).toLocaleDateString();
  const change = entry.after - entry.before;
  const changeText = change > 0 ? `up ${change}` : change < 0 ? `down ${Math.abs(change)}` : "no change";

  return (
    <div className="flex flex-col gap-1 rounded-xl border bg-card p-4">
      <p className="font-semibold">{entry.title}</p>
      <p className="text-xs text-muted-foreground">
        {focus} · {date}
      </p>
      <p className="text-sm">
        Confidence {entry.before} to {entry.after} of 5, {changeText}
      </p>
      {entry.reflection !== "" ? <p className="text-sm text-muted-foreground">{entry.reflection}</p> : null}
    </div>
  );
}
