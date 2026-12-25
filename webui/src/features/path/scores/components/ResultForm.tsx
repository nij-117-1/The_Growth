"use client";

import { useId, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Metric, Score } from "../../types";
import { saveScoreAction } from "../actions";
import { editText, kindOf, parseValue, SCORE_LIMITS } from "../lib/values";

const EXAMPLES = { time: "2:05.4", percent: "82", number: "12.5" };

/** Adds a result, or edits `score` when given. */
export function ResultForm({ metric, today, score, onDone }: { metric: Metric; today: string; score?: Score; onDone?: () => void }) {
  const kind = kindOf(metric.unit);
  const [value, setValue] = useState(score ? editText(score.value, metric.unit) : "");
  const [date, setDate] = useState(score?.date ?? today);
  const [note, setNote] = useState(score?.note ?? "");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [pending, start] = useTransition();
  const valueRef = useRef<HTMLInputElement>(null);
  const uid = useId();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaved("");
    const read = parseValue(value, metric.unit);
    if (!read.ok) {
      setError(read.error);
      valueRef.current?.focus();
      return;
    }
    setError("");
    start(async () => {
      const result = await saveScoreAction({ metricId: metric.id, id: score?.id, value, date, note }).catch(() => ({
        ok: false as const,
        error: "That could not be saved. Check your connection and try again.",
      }));
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (score) {
        onDone?.();
        return;
      }
      setSaved(result.data.newBest ? "Saved. That is your new personal best." : "Saved.");
      setValue("");
      setNote("");
    });
  }

  const unitLabel = kind === "time" ? "time" : metric.unit;

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <div className="space-y-1">
        <label htmlFor={`${uid}-value`} className="font-medium">
          Result{unitLabel ? ` (${unitLabel})` : ""}
        </label>
        <Input
          ref={valueRef}
          id={`${uid}-value`}
          className="min-h-11 md:text-base"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          // The number pad has no colon, so times use the full keyboard.
          inputMode={kind === "time" ? "text" : "decimal"}
          maxLength={SCORE_LIMITS.value}
          autoComplete="off"
          autoFocus={!!score}
          placeholder={`Example: ${EXAMPLES[kind]}`}
          aria-invalid={!!error}
          aria-describedby={`${uid}-help`}
        />
        <p id={`${uid}-help`} className="text-xs text-muted-foreground">
          {kind === "time" ? "Minutes:seconds, like 2:05.4. Under a minute, just 58.4." : "Just the number."}
        </p>
      </div>
      <div className="space-y-1">
        <label htmlFor={`${uid}-date`} className="text-sm font-medium">
          Date
        </label>
        <Input id={`${uid}-date`} type="date" className="min-h-11" value={date} max={today} onChange={(event) => setDate(event.target.value)} />
      </div>
      <div className="space-y-1">
        <label htmlFor={`${uid}-note`} className="text-sm font-medium">
          Note <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <Input id={`${uid}-note`} className="min-h-11" value={note} maxLength={SCORE_LIMITS.note} onChange={(event) => setNote(event.target.value)} />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" className="min-h-11 flex-1" disabled={pending}>
          {pending ? "Saving…" : score ? "Save changes" : "Save result"}
        </Button>
        {score && (
          <Button type="button" variant="outline" className="min-h-11" onClick={onDone}>
            Cancel
          </Button>
        )}
      </div>
      <p role="status" className="text-sm font-medium empty:hidden">
        {saved}
      </p>
    </form>
  );
}
