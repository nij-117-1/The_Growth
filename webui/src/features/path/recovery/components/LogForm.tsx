"use client";

import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { DayLog } from "../../types";
import { dayName, NOTE_MAX } from "../lib/recovery";

interface ChoiceProps {
  legend: string;
  name: string;
  max: number;
  low: string;
  high: string;
  value: number | null;
  onChange: (value: number | null) => void;
}

const OPTION =
  "flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-border bg-background px-2 text-sm font-medium tabular-nums hover:bg-muted peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50";

/** A 1-to-max scale as native radios: arrow keys move, and "Clear" leaves it unanswered. */
function Scale({ legend, name, max, low, high, value, onChange }: ChoiceProps) {
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-sm font-medium">{legend}</legend>
      <div className={cn("grid gap-1.5", max > 5 ? "grid-cols-5 sm:grid-cols-10 lg:grid-cols-5 xl:grid-cols-10" : "grid-cols-5")}>
        {Array.from({ length: max }, (_, index) => index + 1).map((option) => (
          <label key={option} className="min-w-0">
            <input type="radio" name={name} className="peer sr-only" checked={value === option} onChange={() => onChange(option)} />
            <span className={OPTION}>{option}</span>
          </label>
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>1 = {low}</span>
        {value !== null && (
          <button
            type="button"
            className="-my-3 min-h-11 px-2 underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`Clear ${legend}`}
            onClick={() => onChange(null)}
          >
            Clear
          </button>
        )}
        <span className="text-right">
          {max} = {high}
        </span>
      </div>
    </fieldset>
  );
}

const toNumber = (text: string) => (text.trim() === "" ? null : Number(text));
const toText = (value: number | null | undefined) => (value === null || value === undefined ? "" : String(value));

/** What the person has typed. Numbers stay text until they are saved, so a half-typed value is kept. */
interface Answers {
  sleep: string;
  soreness: number | null;
  energy: number | null;
  stress: number | null;
  pain: boolean;
  minutes: string;
  effort: number | null;
  note: string;
}

function toLog(date: string, answers: Answers): DayLog {
  return {
    date,
    sleepHours: toNumber(answers.sleep),
    soreness: answers.soreness,
    energy: answers.energy,
    stress: answers.stress,
    sessionMinutes: toNumber(answers.minutes),
    effort: answers.effort,
    pain: answers.pain,
    note: answers.note,
  };
}

interface LogFormProps {
  today: string;
  date: string;
  /** The saved entry for `date`, if any. The parent remounts the form when the date changes. */
  saved: DayLog | undefined;
  pending: boolean;
  onDateChange: (date: string) => void;
  onSave: (log: DayLog) => void;
  /** Called on every change, so the page can preview today's advice before anything is saved. */
  onDraftChange: (log: DayLog) => void;
}

export function LogForm({ today, date, saved, pending, onDateChange, onSave, onDraftChange }: LogFormProps) {
  const [answers, setAnswers] = useState<Answers>(() => ({
    sleep: toText(saved?.sleepHours),
    soreness: saved?.soreness ?? null,
    energy: saved?.energy ?? null,
    stress: saved?.stress ?? null,
    pain: saved?.pain ?? false,
    minutes: toText(saved?.sessionMinutes),
    effort: saved?.effort ?? null,
    note: saved?.note ?? "",
  }));

  // The optional part opens on its own when the saved entry already uses it.
  const [openExtra] = useState(() => Boolean(saved && (saved.sessionMinutes !== null || saved.effort !== null || saved.note)));

  function change(patch: Partial<Answers>) {
    const next = { ...answers, ...patch };
    setAnswers(next);
    onDraftChange(toLog(date, next));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    onSave(toLog(date, answers));
  }

  return (
    <form onSubmit={submit} className="space-y-5 rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">{date === today ? "Log today" : `Log ${dayName(date)}`}</h2>
          <p className="text-sm text-muted-foreground">About 20 seconds. Skip anything you like.</p>
        </div>
        <label className="space-y-1 text-sm font-medium">
          <span className="block">Day</span>
          <Input
            type="date"
            required
            value={date}
            max={today}
            onChange={(event) => event.target.value && event.target.value <= today && onDateChange(event.target.value)}
            className="h-11 w-44 text-base"
          />
        </label>
      </div>
      {saved && <p className="text-sm text-muted-foreground">You already logged this day. Saving replaces that entry.</p>}

      <label className="block space-y-1.5 text-sm font-medium">
        <span className="block">Hours of sleep</span>
        <Input
          type="number"
          inputMode="decimal"
          min={0}
          max={24}
          step={0.25}
          placeholder="e.g. 7.5"
          value={answers.sleep}
          onChange={(event) => change({ sleep: event.target.value })}
          className="h-11 max-w-40 text-base"
        />
      </label>

      <Scale legend="Energy" name="energy" max={5} low="empty" high="full" value={answers.energy} onChange={(energy) => change({ energy })} />
      <Scale legend="Soreness or stiffness" name="soreness" max={5} low="none" high="very sore" value={answers.soreness} onChange={(soreness) => change({ soreness })} />
      <Scale legend="Stress" name="stress" max={5} low="calm" high="very high" value={answers.stress} onChange={(stress) => change({ stress })} />

      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">Any pain?</legend>
        <div className="grid max-w-60 grid-cols-2 gap-1.5">
          {[false, true].map((option) => (
            <label key={String(option)}>
              <input type="radio" name="pain" className="peer sr-only" checked={answers.pain === option} onChange={() => change({ pain: option })} />
              <span className={OPTION}>{option ? "Yes" : "No"}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <details className="group rounded-lg border bg-background" open={openExtra || undefined}>
        <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-lg px-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
          Training, effort and note (optional)
          <span className="text-xs text-muted-foreground group-open:hidden">Show</span>
          <span className="hidden text-xs text-muted-foreground group-open:inline">Hide</span>
        </summary>
        <div className="space-y-5 border-t p-3">
          <label className="block space-y-1.5 text-sm font-medium">
            <span className="block">Minutes of training, practice or work shift</span>
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              max={1440}
              step={1}
              placeholder="e.g. 60"
              value={answers.minutes}
              onChange={(event) => change({ minutes: event.target.value })}
              className="h-11 max-w-40 text-base"
            />
          </label>
          <Scale legend="How hard did it feel?" name="effort" max={10} low="very light" high="hardest" value={answers.effort} onChange={(effort) => change({ effort })} />
          <label className="block space-y-1.5 text-sm font-medium">
            <span className="block">Note (optional)</span>
            <Textarea
              value={answers.note}
              maxLength={NOTE_MAX}
              placeholder="e.g. Night shift, or left knee felt stiff"
              onChange={(event) => change({ note: event.target.value })}
              className="min-h-20 text-base"
            />
          </label>
        </div>
      </details>

      <Button type="submit" disabled={pending} className="h-11 w-full sm:h-11 sm:w-auto sm:px-8">
        {pending && <Loader2 className="motion-safe:animate-spin" aria-hidden="true" />}
        {pending ? "Saving..." : date === today ? "Save today" : "Save this day"}
      </Button>
    </form>
  );
}
