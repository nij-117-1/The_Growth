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

interface LogFormProps {
  today: string;
  date: string;
  /** The saved entry for `date`, if any. The parent remounts the form when the date changes. */
  saved: DayLog | undefined;
  pending: boolean;
  onDateChange: (date: string) => void;
  onSave: (log: DayLog) => void;
}

export function LogForm({ today, date, saved, pending, onDateChange, onSave }: LogFormProps) {
  const [sleep, setSleep] = useState(toText(saved?.sleepHours));
  const [soreness, setSoreness] = useState(saved?.soreness ?? null);
  const [energy, setEnergy] = useState(saved?.energy ?? null);
  const [stress, setStress] = useState(saved?.stress ?? null);
  const [minutes, setMinutes] = useState(toText(saved?.sessionMinutes));
  const [effort, setEffort] = useState(saved?.effort ?? null);
  const [pain, setPain] = useState(saved?.pain ?? false);
  const [note, setNote] = useState(saved?.note ?? "");

  function submit(event: FormEvent) {
    event.preventDefault();
    onSave({ date, sleepHours: toNumber(sleep), soreness, energy, stress, sessionMinutes: toNumber(minutes), effort, pain, note });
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
          value={sleep}
          onChange={(event) => setSleep(event.target.value)}
          className="h-11 max-w-40 text-base"
        />
      </label>

      <Scale legend="Energy" name="energy" max={5} low="empty" high="full" value={energy} onChange={setEnergy} />
      <Scale legend="Soreness or stiffness" name="soreness" max={5} low="none" high="very sore" value={soreness} onChange={setSoreness} />
      <Scale legend="Stress" name="stress" max={5} low="calm" high="very high" value={stress} onChange={setStress} />

      <fieldset className="space-y-3 border-t pt-4">
        <legend className="sr-only">Work or training</legend>
        <label className="block space-y-1.5 text-sm font-medium">
          <span className="block">Minutes of training, practice or work shift</span>
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            max={1440}
            step={1}
            placeholder="e.g. 60"
            value={minutes}
            onChange={(event) => setMinutes(event.target.value)}
            className="h-11 max-w-40 text-base"
          />
        </label>
        <Scale legend="How hard did it feel?" name="effort" max={10} low="very light" high="hardest" value={effort} onChange={setEffort} />
      </fieldset>

      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">Any pain?</legend>
        <div className="grid max-w-60 grid-cols-2 gap-1.5">
          {[false, true].map((option) => (
            <label key={String(option)}>
              <input type="radio" name="pain" className="peer sr-only" checked={pain === option} onChange={() => setPain(option)} />
              <span className={OPTION}>{option ? "Yes" : "No"}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="block space-y-1.5 text-sm font-medium">
        <span className="block">Note (optional)</span>
        <Textarea
          value={note}
          maxLength={NOTE_MAX}
          placeholder="e.g. Night shift, or left knee felt stiff"
          onChange={(event) => setNote(event.target.value)}
          className="min-h-20 text-base"
        />
      </label>

      <Button type="submit" disabled={pending} className="h-11 w-full sm:h-11 sm:w-auto sm:px-8">
        {pending && <Loader2 className="motion-safe:animate-spin" aria-hidden="true" />}
        {pending ? "Saving..." : date === today ? "Save today" : "Save this day"}
      </Button>
    </form>
  );
}
