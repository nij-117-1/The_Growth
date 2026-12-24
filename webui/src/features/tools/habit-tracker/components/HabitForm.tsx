// src/features/tools/habit-tracker/components/HabitForm.tsx
/** Create or edit a habit: name, how often, whether it is yes/no or counted, and its colour. */
"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { VoiceInput } from "@/features/voice";
import { Label } from "@/components/ui/label";
import { FormSection } from "@/components/ui/form-layout";
import { cn } from "@/lib/utils";
import type { HabitInput } from "../hooks/useHabitStore";
import { COLOR_CLASSES, MAX_TARGET, NAME_MAX, UNIT_MAX } from "../lib/habits";
import { HABIT_COLORS, type Habit, type HabitColor, type HabitFrequency } from "../types";

const WEEKDAY_SHORT = ["S", "M", "T", "W", "T", "F", "S"];
const WEEKDAY_FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

interface HabitFormProps {
  initial?: Habit;
  onSave: (input: HabitInput) => void;
  onCancel?: () => void;
}

export function HabitForm({ initial, onSave, onCancel }: HabitFormProps) {
  const id = useId();
  const [name, setName] = useState(initial?.name ?? "");
  const [frequency, setFrequency] = useState<HabitFrequency>(initial?.frequency ?? "daily");
  const [weekdays, setWeekdays] = useState<number[]>(initial?.weekdays ?? [1, 2, 3, 4, 5]);
  const [timesPerWeek, setTimesPerWeek] = useState(initial?.timesPerWeek ?? 3);
  const [counted, setCounted] = useState(initial ? initial.target !== null : false);
  const [target, setTarget] = useState<number>(initial?.target ?? 8);
  const [unit, setUnit] = useState(initial?.unit ?? "");
  const [color, setColor] = useState<HabitColor>(initial?.color ?? "orange");

  const weekdayError = frequency === "weekdays" && weekdays.length === 0 ? "Pick at least one day." : null;
  const targetError = counted && (!Number.isFinite(target) || target < 1) ? "Target must be at least 1." : null;
  const canSave = name.trim().length > 0 && !weekdayError && !targetError;

  function toggleWeekday(day: number) {
    setWeekdays((current) => (current.includes(day) ? current.filter((d) => d !== day) : [...current, day].sort()));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave) return;
    onSave({
      name: name.trim().slice(0, NAME_MAX),
      frequency,
      weekdays: frequency === "weekdays" ? weekdays : [],
      timesPerWeek: frequency === "perWeek" ? timesPerWeek : 3,
      target: counted ? Math.min(MAX_TARGET, Math.round(target)) : null,
      unit: counted ? unit.trim().slice(0, UNIT_MAX) : "",
      color,
    });
  }

  return (
    <Card>
      <CardContent>
        <form onSubmit={submit} className="space-y-6" aria-label={initial ? `Edit ${initial.name}` : "New habit"}>
          <FormSection title="Basics" description="What you want to do.">
            <div className="space-y-2">
              <Label htmlFor={`${id}-name`}>Name</Label>
              <VoiceInput
                id={`${id}-name`}
                value={name}
                maxLength={NAME_MAX}
                placeholder="e.g. Drink water"
                onChange={(event) => setName(event.target.value)}
                className="h-11 md:h-8"
              />
            </div>
          </FormSection>

          <FormSection title="Schedule" description="How often it comes up.">
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">How often</legend>
            <div className="flex flex-wrap gap-2">
              <ChipButton pressed={frequency === "daily"} onClick={() => setFrequency("daily")}>Every day</ChipButton>
              <ChipButton pressed={frequency === "weekdays"} onClick={() => setFrequency("weekdays")}>Specific days</ChipButton>
              <ChipButton pressed={frequency === "perWeek"} onClick={() => setFrequency("perWeek")}>X times a week</ChipButton>
            </div>

            {frequency === "weekdays" ? (
              <div className="space-y-1 pt-2">
                <div className="flex flex-wrap gap-2" role="group" aria-label="Days of the week">
                  {WEEKDAY_SHORT.map((letter, day) => (
                    <button
                      key={WEEKDAY_FULL[day]}
                      type="button"
                      aria-label={WEEKDAY_FULL[day]}
                      aria-pressed={weekdays.includes(day)}
                      onClick={() => toggleWeekday(day)}
                      className={cn(
                        "flex size-11 items-center justify-center rounded-full border text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring md:size-8",
                        weekdays.includes(day) ? "border-primary bg-primary text-primary-foreground" : "bg-background",
                      )}
                    >
                      {letter}
                    </button>
                  ))}
                </div>
                {weekdayError ? <p role="alert" className="text-sm text-destructive">{weekdayError}</p> : null}
              </div>
            ) : null}

            {frequency === "perWeek" ? (
              <div className="flex items-center gap-2 pt-2">
                <Label htmlFor={`${id}-times`}>Days per week</Label>
                <select
                  id={`${id}-times`}
                  value={timesPerWeek}
                  onChange={(event) => setTimesPerWeek(Number(event.target.value))}
                  className="h-11 rounded-md border bg-background px-3 text-sm md:h-8"
                >
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <span className="text-sm text-muted-foreground">Judged per Monday-to-Sunday week.</span>
              </div>
            ) : null}
          </fieldset>
          </FormSection>

          <FormSection title="Tracking" description="Yes or no, or count toward a daily target.">
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">How to track</legend>
            <div className="flex flex-wrap gap-2">
              <ChipButton pressed={!counted} onClick={() => setCounted(false)}>Yes / no</ChipButton>
              <ChipButton pressed={counted} onClick={() => setCounted(true)}>Count toward a target</ChipButton>
            </div>
            {counted ? (
              <div className="grid gap-3 pt-2 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor={`${id}-target`}>Daily target</Label>
                  <Input
                    id={`${id}-target`}
                    type="number"
                    min={1}
                    max={MAX_TARGET}
                    value={Number.isFinite(target) ? target : ""}
                    onChange={(event) => setTarget(Number(event.target.value))}
                    aria-invalid={targetError ? true : undefined}
                    className="h-11 md:h-8"
                  />
                  {targetError ? <p role="alert" className="text-sm text-destructive">{targetError}</p> : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`${id}-unit`}>Unit</Label>
                  <VoiceInput
                    id={`${id}-unit`}
                    value={unit}
                    maxLength={UNIT_MAX}
                    placeholder="e.g. glasses, pages"
                    onChange={(event) => setUnit(event.target.value)}
                    className="h-11 md:h-8"
                  />
                </div>
              </div>
            ) : null}
          </fieldset>
          </FormSection>

          <FormSection title="Colour" description="Optional. Only changes how the habit looks." collapsible defaultOpen={initial !== undefined && initial.color !== "orange"}>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Colour</legend>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Colour">
              {HABIT_COLORS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-label={option}
                  aria-pressed={color === option}
                  onClick={() => setColor(option)}
                  className={cn(
                    "size-11 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring md:size-9",
                    COLOR_CLASSES[option].bar,
                    color === option && "ring-2 ring-foreground ring-offset-2 ring-offset-background",
                  )}
                />
              ))}
            </div>
          </fieldset>
          </FormSection>

          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            {onCancel ? (
              <Button type="button" variant="outline" onClick={onCancel} className="h-11 md:h-8">
                Cancel
              </Button>
            ) : null}
            <Button type="submit" disabled={!canSave} className="h-11 md:h-8">
              {initial ? "Save changes" : "Add habit"}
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
