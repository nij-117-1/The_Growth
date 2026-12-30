// src/features/practice/practice-log/components/SessionForm.tsx
/** Create or edit one practice session. Keyed by the parent so a new prefill resets it. */
"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent, type RefObject } from "react";
import { ChevronDown, Loader2, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { localDay } from "../lib/dates";
import type { CarryOver } from "../lib/sessions";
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
  next?: string;
  /** Short text shown above the form, for example "Prefilled from the timer". */
  banner?: string;
}

const FEEL_LABELS = ["Poor", "Meh", "OK", "Good", "Great"] as const;
const QUICK_MINUTES = [15, 30, 45, 60, 90] as const;

interface Props {
  today: string;
  defaultSubject: string;
  defaultType: PracticeType;
  /** Skills used before, offered as suggestions. */
  skills: string[];
  /** What the learner meant to work on, from an earlier session. */
  carry: CarryOver | null;
  /** Kept up to date with what is typed, so a timer prefill does not wipe it. */
  draftRef: RefObject<FormPrefill | null>;
  /** Status line after a save, for example "Saved 25 min. This week: 70 of 180 min.". Null when there is none. */
  savedNote: string | null;
  prefill: FormPrefill | null;
  onSaved: (data: PracticeLogData, savedId: string | undefined) => void;
  onCancel: () => void;
}

export function SessionForm({ today, defaultSubject, defaultType, skills, carry, draftRef, savedNote, prefill, onSaved, onCancel }: Props) {
  const editing = Boolean(prefill?.id);
  const [date, setDate] = useState(prefill?.date ?? today);
  const [subject, setSubject] = useState(prefill?.subject ?? defaultSubject);
  const [minutes, setMinutes] = useState(prefill?.minutes ? String(prefill.minutes) : "");
  const [type, setType] = useState<PracticeType>(prefill?.type ?? defaultType);
  const [focus, setFocus] = useState(prefill?.focus ?? "");
  const [effort, setEffort] = useState(prefill?.effort ?? 6);
  const [feel, setFeel] = useState(prefill?.feel ?? 3);
  const [notes, setNotes] = useState(prefill?.notes ?? "");
  const [next, setNext] = useState(prefill?.next ?? "");
  const [open, setOpen] = useState(editing);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const minutesRef = useRef<HTMLInputElement>(null);
  const hasPrefill = prefill !== null;

  // A prefill from the timer or an edit moves the cursor to the first thing to check.
  useEffect(() => {
    if (hasPrefill) minutesRef.current?.focus();
  }, [hasPrefill]);

  useEffect(() => {
    draftRef.current = { id: prefill?.id, date, subject, minutes: Number(minutes) || undefined, type, focus, effort, feel, notes, next };
  }, [draftRef, prefill?.id, date, subject, minutes, type, focus, effort, feel, notes, next]);

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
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
      next,
    };
    startTransition(async () => {
      const result = await savePracticeSessionAction(input, localDay(new Date()));
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onSaved(result.data, result.savedId);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4 max-lg:[&_input]:scroll-mb-20 max-lg:[&_textarea]:scroll-mb-20" aria-busy={pending}>
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-base font-semibold">{editing ? "Edit session" : "Log a session"}</h2>
        {editing ? (
          <Button type="button" variant="ghost" className="h-11 lg:h-8" onClick={onCancel} disabled={pending}>
            <X /> Cancel edit
          </Button>
        ) : null}
      </div>
      {prefill?.banner ? <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">{prefill.banner}</p> : null}

      {carry && !editing ? (
        <div className="rounded-lg border border-primary/40 bg-primary/5 px-3 py-2 text-sm">
          <p className="text-xs font-medium text-muted-foreground">
            Work on this today · {carry.fromAi ? "AI suggestion" : "your note"} from {carry.date}
          </p>
          <p className="mt-0.5 break-words">{carry.text}</p>
          {focus !== carry.text.slice(0, LIMITS.focus) ? (
            <Button type="button" variant="outline" className="mt-2 h-11 lg:h-8" onClick={() => setFocus(carry.text.slice(0, LIMITS.focus))} disabled={pending}>
              Use as focus
            </Button>
          ) : null}
        </div>
      ) : null}

      <Field label="Minutes" htmlFor="pl-minutes">
        <div className="flex flex-wrap gap-2 max-sm:grid max-sm:grid-cols-5">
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
            className="h-11 w-24 max-sm:col-span-5 max-sm:w-full md:h-8 md:max-lg:h-11 md:max-lg:text-base"
          />
          {QUICK_MINUTES.map((m) => (
            <Button key={m} type="button" variant={minutes === String(m) ? "default" : "outline"} aria-pressed={minutes === String(m)} aria-label={`${m} minutes`} className="h-11 min-w-11 md:h-8 md:max-lg:h-11" onClick={() => setMinutes(String(m))} disabled={pending}>
              {m}
            </Button>
          ))}
        </div>
      </Field>

      <Field label="Focus (optional)" htmlFor="pl-focus">
        <Input id="pl-focus" className="md:max-lg:h-11 md:max-lg:text-base" value={focus} maxLength={LIMITS.focus} onChange={(e) => setFocus(e.target.value)} placeholder="What you worked on" disabled={pending} />
      </Field>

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

      <Field label="Next time, work on (optional)" htmlFor="pl-next" hint="One thing. It is shown to you when you log the next session.">
        <Input id="pl-next" className="md:max-lg:h-11 md:max-lg:text-base" value={next} maxLength={LIMITS.focus} onChange={(e) => setNext(e.target.value)} placeholder="e.g. keep my hands up after the kick" disabled={pending} />
      </Field>

      {/* A hidden invalid field cannot be focused by the browser, so open the section for it. */}
      <details className="group rounded-lg border border-border" open={open} onToggle={(e) => setOpen(e.currentTarget.open)} onInvalidCapture={() => setOpen(true)}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
          <span className="min-w-0">
            <span className="font-medium">Details</span>{" "}
            <span className="break-words text-muted-foreground">
              {date === today ? "Today" : date} · {subject || "no skill"} · {PRACTICE_TYPE_LABEL[type]}
              {notes ? " · has notes" : ""}
            </span>
          </span>
          <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
        </summary>
        <div className="space-y-4 border-t border-border p-3">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Date" htmlFor="pl-date">
              <Input id="pl-date" className="md:max-lg:h-11 md:max-lg:text-base" type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} required disabled={pending} />
            </Field>
            <Field label="Type" htmlFor="pl-type">
              <select id="pl-type" className={`${selectClass} md:max-lg:h-11 md:max-lg:text-base`} value={type} onChange={(e) => setType(e.target.value as PracticeType)} disabled={pending}>
                {PRACTICE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {PRACTICE_TYPE_LABEL[t]}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Skill" htmlFor="pl-subject" hint="Add a sub-skill if you like, e.g. “Thai boxing: clinch”.">
            <Input id="pl-subject" className="md:max-lg:h-11 md:max-lg:text-base" list="pl-skills" value={subject} maxLength={LIMITS.subject} onChange={(e) => setSubject(e.target.value)} required disabled={pending} />
            <datalist id="pl-skills">
              {skills.map((k) => (
                <option key={k} value={k} />
              ))}
            </datalist>
          </Field>
          <Field label="Notes" htmlFor="pl-notes">
            <Textarea id="pl-notes" className="md:max-lg:text-base" value={notes} maxLength={LIMITS.notes} onChange={(e) => setNotes(e.target.value)} placeholder="What went well, what felt off, anything to remember" disabled={pending} />
          </Field>
        </div>
      </details>

      {error ? (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {savedNote && !error && !pending && !minutes ? (
        <p role="status" className="rounded-lg bg-success/10 px-3 py-2 text-sm font-medium text-success">
          {savedNote}
        </p>
      ) : null}

      {/* Phones and tablets: Save stays at the bottom of the screen while the form is in view. */}
      <div className="max-lg:[@media(min-height:501px)]:sticky max-lg:bottom-0 max-lg:z-10 max-lg:bg-card max-lg:pt-2 max-lg:pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <Button type="submit" className="h-11 w-full sm:w-auto lg:h-9 max-lg:sm:w-full" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Save />}
          {pending ? "Saving…" : editing ? "Save changes" : "Save session"}
        </Button>
      </div>
    </form>
  );
}
