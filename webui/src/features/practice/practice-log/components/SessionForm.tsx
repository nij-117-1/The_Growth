// src/features/practice/practice-log/components/SessionForm.tsx
/** Create or edit one practice session. Keyed by the parent so a new prefill resets it. */
"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { Loader2, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { localDay } from "../lib/dates";
import { savePracticeSessionAction } from "../actions";
import { LIMITS, PRACTICE_TYPES, PRACTICE_TYPE_LABEL, type PracticeLogData, type PracticeSessionInput, type PracticeType } from "../types";
import { Field, selectClass } from "./fields";

/** Values to start the form with. `id` makes it an edit. */
export interface FormPrefill {
  id?: string;
  date?: string;
  subject?: string;
  minutes?: number;
  focus?: string;
  type?: PracticeType;
  effort?: number;
  feel?: number;
  notes?: string;
  /** Short text shown above the form, for example "Prefilled from the timer". */
  banner?: string;
}

const FEEL_LABELS = ["Poor", "Meh", "OK", "Good", "Great"] as const;

interface Props {
  today: string;
  defaultSubject: string;
  prefill: FormPrefill | null;
  onSaved: (data: PracticeLogData, savedId: string | undefined) => void;
  onCancel: () => void;
}

export function SessionForm({ today, defaultSubject, prefill, onSaved, onCancel }: Props) {
  const editing = Boolean(prefill?.id);
  const [date, setDate] = useState(prefill?.date ?? today);
  const [subject, setSubject] = useState(prefill?.subject ?? defaultSubject);
  const [minutes, setMinutes] = useState(prefill?.minutes ? String(prefill.minutes) : "");
  const [type, setType] = useState<PracticeType>(prefill?.type ?? "drill");
  const [focus, setFocus] = useState(prefill?.focus ?? "");
  const [effort, setEffort] = useState(prefill?.effort ?? 6);
  const [feel, setFeel] = useState(prefill?.feel ?? 3);
  const [notes, setNotes] = useState(prefill?.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();
  const minutesRef = useRef<HTMLInputElement>(null);
  const hasPrefill = prefill !== null;

  // A prefill from the timer or an edit moves the cursor to the first thing to check.
  useEffect(() => {
    if (hasPrefill) minutesRef.current?.focus();
  }, [hasPrefill]);

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    const input: PracticeSessionInput = {
      ...(prefill?.id ? { id: prefill.id } : {}),
      date,
      subject,
      minutes: Number(minutes),
      focus,
      type,
      effort,
      feel,
      notes,
    };
    startTransition(async () => {
      const result = await savePracticeSessionAction(input, localDay(new Date()));
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSaved(true);
      if (!editing) {
        setMinutes("");
        setFocus("");
        setNotes("");
      }
      onSaved(result.data, result.savedId);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4" aria-busy={pending}>
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-base font-semibold">{editing ? "Edit session" : "Log a session"}</h2>
        {editing ? (
          <Button type="button" variant="ghost" className="h-11 sm:h-8" onClick={onCancel} disabled={pending}>
            <X /> Cancel edit
          </Button>
        ) : null}
      </div>
      {prefill?.banner ? <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">{prefill.banner}</p> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date" htmlFor="pl-date">
          <Input id="pl-date" type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} required disabled={pending} />
        </Field>
        <Field label="Minutes" htmlFor="pl-minutes" hint={`1 to ${LIMITS.minutesMax}`}>
          <Input
            id="pl-minutes"
            ref={minutesRef}
            type="number"
            inputMode="numeric"
            min={1}
            max={LIMITS.minutesMax}
            step={1}
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            placeholder="e.g. 45"
            required
            disabled={pending}
          />
        </Field>
      </div>

      <Field label="Skill" htmlFor="pl-subject" hint="Defaults to your master subject. Add a sub-skill if you like, e.g. “Thai boxing: clinch”.">
        <Input id="pl-subject" value={subject} maxLength={LIMITS.subject} onChange={(e) => setSubject(e.target.value)} required disabled={pending} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Type" htmlFor="pl-type">
          <select id="pl-type" className={selectClass} value={type} onChange={(e) => setType(e.target.value as PracticeType)} disabled={pending}>
            {PRACTICE_TYPES.map((t) => (
              <option key={t} value={t}>
                {PRACTICE_TYPE_LABEL[t]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Focus" htmlFor="pl-focus" hint="What you worked on">
          <Input id="pl-focus" value={focus} maxLength={LIMITS.focus} onChange={(e) => setFocus(e.target.value)} placeholder="e.g. teep and roundhouse combos" disabled={pending} />
        </Field>
      </div>

      <Field label={`Effort (RPE): ${effort} of 10`} htmlFor="pl-effort" hint="1 is very easy, 10 is the hardest you can do.">
        <input
          id="pl-effort"
          type="range"
          min={1}
          max={10}
          step={1}
          value={effort}
          onChange={(e) => setEffort(Number(e.target.value))}
          disabled={pending}
          aria-valuetext={`${effort} of 10`}
          className="h-11 w-full cursor-pointer accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        />
      </Field>

      <fieldset className="space-y-1.5" disabled={pending}>
        <legend className="text-sm font-medium">How did it feel?</legend>
        <div className="grid grid-cols-5 gap-1.5">
          {FEEL_LABELS.map((label, i) => {
            const value = i + 1;
            const active = feel === value;
            return (
              <label
                key={label}
                className={cn(
                  "flex min-h-11 cursor-pointer flex-col items-center justify-center rounded-lg border px-1 py-1 text-center text-xs transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                  active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:bg-muted",
                )}
              >
                <input type="radio" name="pl-feel" value={value} checked={active} onChange={() => setFeel(value)} className="sr-only" />
                <span className="text-sm font-semibold">{value}</span>
                <span>{label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <Field label="Notes" htmlFor="pl-notes">
        <Textarea id="pl-notes" value={notes} maxLength={LIMITS.notes} onChange={(e) => setNotes(e.target.value)} placeholder="What went well, what felt off, anything to remember" disabled={pending} />
      </Field>

      {error ? (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {saved && !error && !pending ? (
        <p role="status" className="text-sm text-emerald-600 dark:text-emerald-400">
          Session saved.
        </p>
      ) : null}

      <Button type="submit" className="h-11 w-full sm:h-9 sm:w-auto" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : <Save />}
        {pending ? "Saving…" : editing ? "Save changes" : "Save session"}
      </Button>
    </form>
  );
}
