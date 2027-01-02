// src/features/tools/daily-schedule/components/HabitForm.tsx
/** Create or edit a scheduled task: name, type (Task or Counter), time and section, how often, colour. */
"use client";

import Link from "next/link";
import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { VoiceInput } from "@/features/voice";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { HabitInput } from "../hooks/useHabitStore";
import { cleanLink, COLOR_CLASSES, describeFrequency, formatTime, LINK_MAX, MAX_TARGET, NAME_MAX, NOTE_MAX, UNIT_MAX } from "../lib/habits";
import { resolveSectionId, sectionForTime } from "../lib/sections";
import { HABIT_COLORS, type Habit, type HabitColor, type HabitFrequency, type Section } from "../types";

const WEEKDAY_SHORT = ["S", "M", "T", "W", "T", "F", "S"];
const WEEKDAY_FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** Common times of day, one tap each. "Any time" clears the time. */
const TIME_CHIPS: [string, string][] = [
  ["Morning", "07:00"],
  ["Midday", "12:00"],
  ["Evening", "18:00"],
];

/** What the quick-add row already has typed, carried into the full form so nothing is retyped. */
export interface HabitDraft {
  name: string;
  time: string | null;
}

interface HabitFormProps {
  initial?: Habit;
  /** Starting values for a new task (ignored when editing). */
  draft?: HabitDraft;
  /** The user's sections, in list order. */
  sections: Section[];
  onSave: (input: HabitInput) => void;
  onCancel?: () => void;
  /** Focus the name on open. Off when the form is shown but not asked for. */
  autoFocus?: boolean;
  /** Names of the active tasks, so a repeat can be pointed out (a hint only, never blocks saving). */
  takenNames?: string[];
}

export function HabitForm({ initial, draft, sections, onSave, onCancel, autoFocus = true, takenNames }: HabitFormProps) {
  const id = useId();
  const [name, setName] = useState(initial?.name ?? draft?.name ?? "");
  /** Task (yes or no, once a day) or Counter (count toward a number). */
  const [counted, setCounted] = useState(initial ? initial.target !== null : false);
  const [target, setTarget] = useState<number>(initial?.target ?? 8);
  const [unit, setUnit] = useState(initial?.unit ?? "");
  const [frequency, setFrequency] = useState<HabitFrequency>(initial?.frequency ?? "daily");
  const [weekdays, setWeekdays] = useState<number[]>(initial?.weekdays ?? [1, 2, 3, 4, 5]);
  const [timesPerWeek, setTimesPerWeek] = useState(initial?.timesPerWeek ?? 3);
  const [color, setColor] = useState<HabitColor>(initial?.color ?? "orange");
  // New tasks start with a time to adjust; an edited task keeps "any time" if that is what it had.
  const [time, setTime] = useState(initial ? (initial.time ?? "") : draft ? (draft.time ?? "") : "09:00");
  /**
   * The section the user picked. Undefined means "not picked yet": a new task then follows its time
   * of day, so moving the time moves the section too, until the user chooses one.
   */
  const [sectionPick, setSectionPick] = useState<string | null | undefined>(initial ? (initial.sectionId ?? null) : undefined);
  const sectionId = resolveSectionId(sectionPick === undefined ? sectionForTime(time || null, sections) : sectionPick, sections);
  const sectionName = sections.find((section) => section.id === sectionId)?.name ?? "Anytime";

  const [cue, setCue] = useState(initial?.cue ?? "");
  const [tiny, setTiny] = useState(initial?.tiny ?? "");
  const [why, setWhy] = useState(initial?.why ?? "");
  const [link, setLink] = useState(initial?.link ?? "");
  const linkError = link.trim() && cleanLink(link) === null ? "Use a page path that starts with / (for example /tasks/promises) or a web address that starts with https://." : null;

  const weekdayError = frequency === "weekdays" && weekdays.length === 0 ? "Pick at least one day." : null;
  const targetError = counted && (!Number.isFinite(target) || target < 1) ? "Target must be at least 1." : null;
  const [submitted, setSubmitted] = useState(false);
  const nameError = submitted && !name.trim() ? "Give the task a name." : null;
  const repeatOf = initial || !name.trim() ? null : (takenNames ?? []).find((taken) => taken.toLowerCase() === name.trim().toLowerCase()) ?? null;

  function toggleWeekday(day: number) {
    setWeekdays((current) => (current.includes(day) ? current.filter((d) => d !== day) : [...current, day].sort()));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    if (!name.trim()) {
      document.getElementById(`${id}-name`)?.focus();
      return;
    }
    if (weekdayError) {
      document.getElementById(`${id}-day-0`)?.focus();
      return;
    }
    if (targetError) {
      document.getElementById(`${id}-target`)?.focus();
      return;
    }
    if (linkError) {
      document.getElementById(`${id}-link`)?.focus();
      return;
    }
    onSave({
      name: name.trim().slice(0, NAME_MAX),
      frequency,
      weekdays: frequency === "weekdays" ? weekdays : [],
      timesPerWeek: frequency === "perWeek" ? timesPerWeek : 3,
      target: counted ? Math.min(MAX_TARGET, Math.round(target)) : null,
      unit: counted ? unit.trim().slice(0, UNIT_MAX) : "",
      color,
      time: time || null,
      sectionId,
      cue: cue.trim(),
      tiny: tiny.trim(),
      why: why.trim(),
      link: cleanLink(link) ?? "",
    });
  }

  return (
    <Card>
      <CardContent>
        <form onSubmit={submit} noValidate className="space-y-5" aria-label={initial ? `Edit ${initial.name}` : "New task"}>
          {/* Says in plain words what will be saved, so the user does not have to guess from the fields. */}
          <p aria-live="polite" className="rounded-md bg-muted/50 px-3 py-2 text-sm">
            <span className="font-medium">{name.trim() || "Untitled task"}</span>
            {" · "}
            {counted ? `Counter to ${Number.isFinite(target) && target > 0 ? target : "?"}${unit.trim() ? ` ${unit.trim()}` : ""}` : "Task, yes or no"}
            {" · "}
            {time ? formatTime(time) : "any time"}
            {" · "}
            {sectionName}
            {" · "}
            {describeFrequency({ frequency, weekdays: frequency === "weekdays" ? weekdays : [], timesPerWeek: frequency === "perWeek" ? timesPerWeek : 3 })}
          </p>

          <div className="space-y-2">
            <Label htmlFor={`${id}-name`}>Task name</Label>
            <VoiceInput
              id={`${id}-name`}
              value={name}
              autoFocus={autoFocus}
              required
              maxLength={NAME_MAX}
              placeholder="e.g. Drink water"
              aria-invalid={nameError ? true : undefined}
              aria-describedby={nameError ? `${id}-name-error` : undefined}
              onChange={(event) => setName(event.target.value)}
              className="h-11 md:h-9"
            />
            {nameError ? <p id={`${id}-name-error`} role="alert" className="text-sm text-destructive">{nameError}</p> : null}
            {repeatOf ? (
              <p role="status" className="text-sm text-muted-foreground">
                You already have “{repeatOf}”. You can still add this one.
              </p>
            ) : null}
          </div>

          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">Type</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              <TypeCard pressed={!counted} title="Task" hint="Tick it off once a day." onClick={() => setCounted(false)} />
              <TypeCard pressed={counted} title="Counter" hint="Count toward a number, like 8 glasses." onClick={() => setCounted(true)} />
            </div>
            {/* Only a counter has a target and a unit, so only a counter shows them. */}
            {counted ? (
              <div className="grid gap-3 pt-2 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor={`${id}-target`}>Daily target</Label>
                  <Input
                    id={`${id}-target`}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={MAX_TARGET}
                    value={target || ""}
                    onChange={(event) => setTarget(Number(event.target.value))}
                    aria-invalid={targetError ? true : undefined}
                    aria-describedby={targetError ? `${id}-target-error` : undefined}
                    className="h-11 md:h-9"
                  />
                  {targetError ? <p id={`${id}-target-error`} role="alert" className="text-sm text-destructive">{targetError}</p> : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`${id}-unit`}>Unit (optional)</Label>
                  <VoiceInput
                    id={`${id}-unit`}
                    value={unit}
                    maxLength={UNIT_MAX}
                    placeholder="e.g. glasses, pages"
                    onChange={(event) => setUnit(event.target.value)}
                    className="h-11 md:h-9"
                  />
                </div>
              </div>
            ) : null}
          </fieldset>

          <div className="space-y-2">
            <Label htmlFor={`${id}-time`}>Time</Label>
            <Input
              id={`${id}-time`}
              type="time"
              value={time}
              aria-describedby={`${id}-time-hint`}
              onChange={(event) => setTime(event.target.value)}
              className="h-11 w-40 md:h-9"
            />
            <div className="flex flex-wrap gap-2" role="group" aria-label="Common times">
              {TIME_CHIPS.map(([label, value]) => (
                <ChipButton key={label} pressed={time === value} onClick={() => setTime(value)}>
                  {label}
                </ChipButton>
              ))}
              <ChipButton pressed={time === ""} onClick={() => setTime("")}>
                Any time
              </ChipButton>
            </div>
            <p id={`${id}-time-hint`} className="text-sm text-muted-foreground">Leave empty to do it at any time of day.</p>
          </div>

          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">Section</legend>
            <div className="flex flex-wrap gap-2">
              {sections.map((section) => (
                <ChipButton key={section.id} pressed={sectionId === section.id} onClick={() => setSectionPick(section.id)}>
                  {section.name}
                </ChipButton>
              ))}
              <ChipButton pressed={sectionId === null} onClick={() => setSectionPick(null)}>
                Anytime
              </ChipButton>
            </div>
            <p className="text-sm text-muted-foreground">
              {sectionPick === undefined ? "Follows the time. Pick one to keep it here." : "Kept in this section, whatever the time."}
            </p>
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">How often</legend>
            <div className="flex flex-wrap gap-2">
              <ChipButton pressed={frequency === "daily"} onClick={() => setFrequency("daily")}>Every day</ChipButton>
              <ChipButton pressed={frequency === "weekdays"} onClick={() => setFrequency("weekdays")}>Specific days</ChipButton>
              <ChipButton pressed={frequency === "perWeek"} onClick={() => setFrequency("perWeek")}>Times a week</ChipButton>
            </div>

            {frequency === "weekdays" ? (
              <div className="space-y-1 pt-2">
                <div className="grid max-w-sm grid-cols-7 gap-1" role="group" aria-label="Days of the week">
                  {WEEKDAY_SHORT.map((letter, day) => (
                    <button
                      key={WEEKDAY_FULL[day]}
                      id={`${id}-day-${day}`}
                      type="button"
                      aria-label={WEEKDAY_FULL[day]}
                      aria-pressed={weekdays.includes(day)}
                      aria-describedby={weekdayError ? `${id}-days-error` : undefined}
                      onClick={() => toggleWeekday(day)}
                      className={cn(
                        "flex h-11 items-center justify-center rounded-md border text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        weekdays.includes(day) ? "border-primary bg-primary text-primary-foreground" : "bg-background",
                      )}
                    >
                      {letter}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <ChipButton pressed={sameDays(weekdays, [1, 2, 3, 4, 5])} onClick={() => setWeekdays([1, 2, 3, 4, 5])}>
                    Weekdays
                  </ChipButton>
                  <ChipButton pressed={sameDays(weekdays, [0, 6])} onClick={() => setWeekdays([0, 6])}>
                    Weekends
                  </ChipButton>
                </div>
                {weekdayError ? <p id={`${id}-days-error`} role="alert" className="text-sm text-destructive">{weekdayError}</p> : null}
              </div>
            ) : null}

            {frequency === "perWeek" ? (
              <div className="space-y-2 pt-2" role="group" aria-label="Days per week">
                <p className="text-sm text-muted-foreground">Any days, Monday to Sunday. How many times a week?</p>
                <div className="flex flex-wrap gap-2">
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                    <ChipButton key={n} pressed={timesPerWeek === n} onClick={() => setTimesPerWeek(n)}>
                      {n}×
                    </ChipButton>
                  ))}
                </div>
              </div>
            ) : null}
          </fieldset>

          <details open={Boolean(initial?.cue || initial?.tiny || initial?.why || initial?.link)}>
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">Make it easier to keep (optional)</summary>
            <div className="space-y-3 pt-1">
              {(
                [
                  ["cue", "After I…", "e.g. finish breakfast", cue, setCue],
                  ["tiny", "Two-minute version that still counts", "e.g. read one page", tiny, setTiny],
                  ["why", "Why this matters to me", "e.g. I sleep better", why, setWhy],
                ] as const
              ).map(([key, label, placeholder, value, set]) => (
                <div key={key} className="space-y-1">
                  <Label htmlFor={`${id}-${key}`}>{label}</Label>
                  <Input id={`${id}-${key}`} value={value} maxLength={NOTE_MAX} placeholder={placeholder} onChange={(event) => set(event.target.value)} className="h-11 md:h-9" />
                </div>
              ))}
              <div className="space-y-1">
                <Label htmlFor={`${id}-link`}>Link to open (optional)</Label>
                <Input
                  id={`${id}-link`}
                  value={link}
                  maxLength={LINK_MAX}
                  inputMode="url"
                  placeholder="e.g. /tasks/promises or https://example.com"
                  aria-invalid={linkError ? true : undefined}
                  aria-describedby={`${id}-link-hint`}
                  onChange={(event) => setLink(event.target.value)}
                  className="h-11 md:h-9"
                />
                {linkError ? (
                  <p id={`${id}-link-hint`} role="alert" className="text-sm text-destructive">
                    {linkError}
                  </p>
                ) : (
                  <p id={`${id}-link-hint`} className="text-xs text-muted-foreground">
                    A page in this app, or a website. It opens in the same tab.
                  </p>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                Want a reminder? <Link href="/tasks/reminders" className="underline">Add one in Reminders</Link> (save this task first).
              </p>
            </div>
          </details>

          <fieldset>
            <legend className="mb-2 text-sm font-medium">Colour</legend>
            <div className="flex flex-wrap gap-2">
              {HABIT_COLORS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-label={option}
                  aria-pressed={color === option}
                  onClick={() => setColor(option)}
                  className="flex size-11 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span
                    className={cn(
                      "size-7 rounded-full",
                      COLOR_CLASSES[option].bar,
                      color === option && "ring-2 ring-foreground ring-offset-2 ring-offset-card",
                    )}
                  />
                </button>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {onCancel ? (
              <Button type="button" variant="outline" onClick={onCancel} className="h-11 w-full sm:w-auto md:h-9">
                Cancel
              </Button>
            ) : null}
            <Button type="submit" className="h-11 w-full sm:w-auto md:h-9">
              {initial ? "Save changes" : "Add task"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

/** True when both lists hold the same days, in any order. */
function sameDays(a: number[], b: number[]): boolean {
  return a.length === b.length && b.every((day) => a.includes(day));
}

function TypeCard({ pressed, title, hint, onClick }: { pressed: boolean; title: string; hint: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "flex min-h-11 flex-col items-start gap-0.5 rounded-lg border px-3 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring",
        pressed ? "border-primary bg-primary/10" : "bg-background hover:bg-muted/50",
      )}
    >
      <span className="text-sm font-semibold">{title}</span>
      <span className="text-xs text-muted-foreground">{hint}</span>
    </button>
  );
}

function ChipButton({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <Button
      type="button"
      size="sm"
      variant={pressed ? "default" : "outline"}
      aria-pressed={pressed}
      onClick={onClick}
      className="h-11 rounded-full md:h-9"
    >
      {children}
    </Button>
  );
}
