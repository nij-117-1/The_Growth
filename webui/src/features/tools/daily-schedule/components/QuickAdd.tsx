// src/features/tools/daily-schedule/components/QuickAdd.tsx
/** Add a task from Today in one line: a name and an optional time. Everything else takes its default. */
"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VoiceInput } from "@/features/voice";
import type { HabitInput, HabitStore } from "../hooks/useHabitStore";
import { formatTime, MAX_HABITS, NAME_MAX } from "../lib/habits";
import { sectionForTime } from "../lib/sections";
import { HABIT_COLORS, type Section } from "../types";
import type { HabitDraft } from "./HabitForm";

interface QuickAddProps {
  store: HabitStore;
  /** Opens the full form with the name and time already filled in. */
  onMoreOptions: (draft: HabitDraft) => void;
}

/** Defaults for a quick-added task: every day, yes/no, any time. The colour rotates so tasks are easy to tell apart. */
function quickDefaults(count: number, time: string | null, sections: Section[]): HabitInput {
  return {
    name: "",
    frequency: "daily",
    weekdays: [],
    timesPerWeek: 3,
    target: null,
    unit: "",
    color: HABIT_COLORS[count % HABIT_COLORS.length],
    time,
    sectionId: sectionForTime(time, sections),
  };
}

export function QuickAdd({ store, onMoreOptions }: QuickAddProps) {
  const id = useId();
  const nameRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState("");
  const [time, setTime] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const full = store.habits.length >= MAX_HABITS;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = name.trim().slice(0, NAME_MAX);
    if (!trimmed) {
      setAdded(null);
      setError("Give the task a name first.");
      nameRef.current?.focus();
      return;
    }
    if (full) return;
    const at = time || null;
    store.addHabit({ ...quickDefaults(store.habits.length, at, store.sections), name: trimmed });
    setError(null);
    setAdded(`Added ${trimmed}${time ? `, at ${formatTime(time)}` : ", any time"}.`);
    setName("");
    setTime("");
    nameRef.current?.focus();
  }

  return (
    <section aria-labelledby={`${id}-heading`} className="rounded-xl border bg-card p-4">
      <h2 id={`${id}-heading`} className="text-base font-semibold">Add a task</h2>
      <form onSubmit={submit} noValidate className="mt-3 space-y-3" aria-label="Add a task">
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-name`}>Task name</Label>
          <VoiceInput
            id={`${id}-name`}
            ref={nameRef}
            value={name}
            maxLength={NAME_MAX}
            placeholder="e.g. Call Mum"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            onChange={(event) => {
              setName(event.target.value);
              if (error) setError(null);
            }}
            className="h-11 md:h-9"
          />
          {error ? <p id={`${id}-error`} role="alert" className="text-sm text-destructive">{error}</p> : null}
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-time`}>Time</Label>
            <Input
              id={`${id}-time`}
              type="time"
              value={time}
              onChange={(event) => setTime(event.target.value)}
              aria-describedby={`${id}-time-hint`}
              className="h-11 w-36 md:h-9"
            />
          </div>
          <Button type="submit" disabled={full} className="h-11 flex-1 sm:flex-none md:h-9">
            <Plus />
            Add task
          </Button>
        </div>
        <p id={`${id}-time-hint`} className="text-xs text-muted-foreground">
          {full ? `Limit of ${MAX_HABITS} tasks reached. Archive one under Manage.` : "Leave the time empty for any time of day."}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
          <p role="status" className="min-w-0 text-sm text-primary">
            {added ?? ""}
          </p>
          <Button
            type="button"
            variant="link"
            className="h-11 px-0 md:h-8"
            onClick={() => onMoreOptions({ name: name.trim(), time: time || null })}
          >
            More options
          </Button>
        </div>
      </form>
    </section>
  );
}
