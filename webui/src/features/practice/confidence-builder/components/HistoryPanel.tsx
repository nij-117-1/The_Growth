"use client";
// Progress tab: a summary, the change by focus area, and one row per finished task, newest first.
// A row's note can be edited, and the row can be deleted with a second tap. Ported from the RN HistoryPanel.
import { useState } from "react";
import { HeartHandshake, Pencil, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { VoiceTextarea } from "@/features/voice";
import { cn } from "@/lib/utils";
import { focusLabelOf } from "../options";
import { trendsByFocus } from "../lib/log";
import { REFLECTION_MAX } from "../lib/validate";
import type { ConfidenceEntry, ConfidenceSummary } from "../types";
import { TwoTapButton } from "./TwoTapButton";

interface HistoryPanelProps {
  entries: ConfidenceEntry[];
  summary: ConfidenceSummary;
  onEdit: (id: string, reflection: string) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
}

function changeText(gain: number): string {
  return `${gain > 0 ? "+" : ""}${gain.toFixed(1)} on average`;
}

export function HistoryPanel({ entries, summary, onEdit, onDelete }: HistoryPanelProps) {
  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-8 text-center">
        <HeartHandshake className="size-8 text-muted-foreground" aria-hidden />
        <p className="font-medium">No tasks finished yet</p>
        <p className="text-sm text-muted-foreground">Finish a task and it appears here with your before and after ratings.</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          For example: &quot;Ask one question in your next team meeting&quot;, rated 2 of 5 before and 3 of 5 after.
        </p>
      </div>
    );
  }

  const gain = summary.averageGain === null ? "Not enough yet" : changeText(summary.averageGain);
  const trends = trendsByFocus(entries);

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
          {trends.length > 0 ? (
            <div className="flex flex-col gap-2 border-t pt-4">
              <p className="text-sm font-medium">By area</p>
              <ul className="flex flex-col gap-1.5 text-sm">
                {trends.map((trend) => (
                  <li key={trend.focus} className="flex flex-wrap justify-between gap-2">
                    <span>{focusLabelOf(trend.focus)}</span>
                    <span className="text-muted-foreground">
                      {trend.count} task{trend.count === 1 ? "" : "s"} · {changeText(trend.averageGain)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {[...entries].reverse().map((entry) => (
        <EntryRow key={entry.id} entry={entry} onEdit={onEdit} onDelete={onDelete} />
      ))}
    </div>
  );
}

/** Five steps with the before rating (grey) and the after rating (green) marked. The words beside it say the same. */
function RatingTrack({ before, after }: { before: number; after: number }) {
  const low = Math.min(before, after);
  const high = Math.max(before, after);
  return (
    <span aria-hidden className="flex w-28 shrink-0 gap-1">
      {[1, 2, 3, 4, 5].map((step) => (
        <span
          key={step}
          className={cn(
            "h-2 flex-1 rounded-full",
            step === after ? "bg-primary" : step === before ? "bg-muted-foreground/60" : step > low && step < high ? "bg-primary/30" : "bg-muted"
          )}
        />
      ))}
    </span>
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

function EntryRow({
  entry,
  onEdit,
  onDelete,
}: {
  entry: ConfidenceEntry;
  onEdit: (id: string, reflection: string) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(entry.reflection);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const focus = focusLabelOf(entry.focus);
  const date = new Date(entry.completedAt).toLocaleDateString();
  const change = entry.after - entry.before;
  const changeWord = change > 0 ? `up ${change}` : change < 0 ? `down ${Math.abs(change)}` : "no change";

  async function save() {
    setBusy(true);
    setError(null);
    const ok = await onEdit(entry.id, draft);
    setBusy(false);
    if (ok) setEditing(false);
    else setError("Could not save this note. Try again.");
  }

  async function remove() {
    setBusy(true);
    setError(null);
    const ok = await onDelete(entry.id);
    if (!ok) {
      setBusy(false);
      setError("Could not delete this entry. Try again.");
    }
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-card p-4">
      <p className="font-semibold">{entry.title}</p>
      <p className="text-xs text-muted-foreground">
        {focus} · {date}
      </p>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <RatingTrack before={entry.before} after={entry.after} />
        <span>
          Confidence {entry.before} to {entry.after} of 5, {changeWord}
        </span>
      </div>

      {editing ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor={`cb-note-${entry.id}`}>Note</Label>
          <VoiceTextarea
            id={`cb-note-${entry.id}`}
            value={draft}
            maxLength={REFLECTION_MAX}
            disabled={busy}
            onChange={(event) => setDraft(event.target.value.slice(0, REFLECTION_MAX))}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="button" className="h-11 sm:h-9" disabled={busy} onClick={() => void save()}>
              Save note
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="h-11 sm:h-9"
              disabled={busy}
              onClick={() => {
                setDraft(entry.reflection);
                setEditing(false);
                setError(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <>
          {entry.reflection !== "" ? <p className="text-sm text-muted-foreground">{entry.reflection}</p> : null}
          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              className="h-11 gap-1.5 sm:h-8"
              disabled={busy}
              onClick={() => {
                setDraft(entry.reflection);
                setEditing(true);
              }}
            >
              <Pencil className="size-4" />
              {entry.reflection !== "" ? "Edit note" : "Add note"}
            </Button>
            <TwoTapButton
              idleLabel="Delete"
              confirmLabel={`Tap again to delete "${entry.title}"`}
              disabled={busy}
              className="h-11 sm:h-8"
              onConfirm={() => void remove()}
            />
          </div>
        </>
      )}

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
