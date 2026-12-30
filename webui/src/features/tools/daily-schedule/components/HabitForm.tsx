// src/features/tools/daily-schedule/components/HabitForm.tsx
/** Create or edit a scheduled task: name, time of day, how often, whether it is yes/no or counted, and its colour. */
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
import { COLOR_CLASSES, MAX_TARGET, NAME_MAX, NOTE_MAX, UNIT_MAX } from "../lib/habits";
import { HABIT_COLORS, type Habit, type HabitColor, type HabitFrequency } from "../types";

const WEEKDAY_SHORT = ["S", "M", "T", "W", "T", "F", "S"];
const WEEKDAY_FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** What the quick-add row already has typed, carried into the full form so nothing is retyped. */
export interface HabitDraft {
  name: string;
  time: string | null;
}

interface HabitFormProps {
  initial?: Habit;
  /** Starting values for a new task (ignored when editing). */
  draft?: HabitDraft;
  onSave: (input: HabitInput) => void;
  onCancel?: () => void;
}

export function HabitForm({ initial, draft, onSave, onCancel }: HabitFormProps) {
  const id = useId();
  const [name, setName] = useState(initial?.name ?? draft?.name ?? "");
  const [frequency, setFrequency] = useState<HabitFrequency>(initial?.frequency ?? "daily");
  const [weekdays, setWeekdays] = useState<number[]>(initial?.weekdays ?? [1, 2, 3, 4, 5]);
  const [timesPerWeek, setTimesPerWeek] = useState(initial?.timesPerWeek ?? 3);
  const [counted, setCounted] = useState(initial ? initial.target !== null : false);
  const [target, setTarget] = useState<number>(initial?.target ?? 8);
  const [unit, setUnit] = useState(initial?.unit ?? "");
  const [color, setColor] = useState<HabitColor>(initial?.color ?? "orange");
  // New tasks start with a time to adjust; an edited task keeps "any time" if that is what it had.
  const [time, setTime] = useState(initial ? (initial.time ?? "") : draft ? (draft.time ?? "") : "09:00");

  const [cue, setCue] = useState(initial?.cue ?? "");
  const [tiny, setTiny] = useState(initial?.tiny ?? "");
  const [why, setWhy] = useState(initial?.why ?? "");

  const weekdayError = frequency === "weekdays" && weekdays.length === 0 ? "Pick at least one day." : null;
  const targetError = counted && (!Number.isFinite(target) || target < 1) ? "Target must be at least 1." : null;
  const [submitted, setSubmitted] = useState(false);
  const nameError = submitted && !name.trim() ? "Give the task a name." : null;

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
    onSave({
      name: name.trim().slice(0, NAME_MAX),
      frequency,
      weekdays: frequency === "weekdays" ? weekdays : [],
      timesPerWeek: frequency === "perWeek" ? timesPerWeek : 3,
      target: counted ? Math.min(MAX_TARGET, Math.round(target)) : null,
      unit: counted ? unit.trim().slice(0, UNIT_MAX) : "",
      color,
      time: time || null,
      cue: cue.trim(),
      tiny: tiny.trim(),
      why: why.trim(),
    });
  }

  return (
    <Card>
      <CardContent>
        <form onSubmit={submit} noValidate className="space-y-5" aria-label={initial ? `Edit ${initial.name}` : "New task"}>
          <div className="space-y-2">
            <Label htmlFor={`${id}-name`}>Task name</Label>
            <VoiceInput
              id={`${id}-name`}
              value={name}
              autoFocus
              required
              maxLength={NAME_MAX}
              placeholder="e.g. Drink water"
              aria-invalid={nameError ? true : undefined}
              aria-describedby={nameError ? `${id}-name-error` : undefined}
              onChange={(event) => setName(event.target.value)}
              className="h-11 md:h-9"
            />
            {nameError ? <p id={`${id}-name-error`} role="alert" className="text-sm text-destructive">{nameError}</p> : null}
          </div>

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
            <p id={`${id}-time-hint`} className="text-sm text-muted-foreground">Leave empty to do it at any time of day.</p>
          </div>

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
                {weekdayError ? <p id={`${id}-days-error`} role="alert" className="text-sm text-destructive">{weekdayError}</p> : null}
              </div>
            ) : null}

            {frequency === "perWeek" ? (
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <Label htmlFor={`${id}-times`}>Days per week</Label>
                <select
                  id={`${id}-times`}
                  value={timesPerWeek}
                  onChange={(event) => setTimesPerWeek(Number(event.target.value))}
                  className="h-11 rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-9"
                >
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <span className="text-sm text-muted-foreground">Any days, Monday to Sunday.</span>
              </div>
            ) : null}
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">How to track</legend>
            <div className="flex flex-wrap gap-2">
              <ChipButton pressed={!counted} onClick={() => setCounted(false)}>Yes / no</ChipButton>
              <ChipButton pressed={counted} onClick={() => setCounted(true)}>Count to a target</ChipButton>
            </div>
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

          <details open={Boolean(initial?.cue || initial?.tiny || initial?.why)}>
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

          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            {onCancel ? (
              <Button type="button" variant="outline" onClick={onCancel} className="h-11 md:h-8">
                Cancel
              </Button>
            ) : null}
            <Button type="submit" className="h-11 md:h-8">
              {initial ? "Save changes" : "Add task"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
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
      className="h-11 rounded-full md:h-7"
    >
      {children}
    </Button>
  );
}
