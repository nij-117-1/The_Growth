// src/features/tools/daily-schedule/components/NextUp.tsx
/** The one task to do next, with a single button that marks it done (counted tasks log their full target). */
"use client";

import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { HabitStore } from "../hooks/useHabitStore";
import { amountOn, describeFrequency, formatTime } from "../lib/habits";
import { weekCount } from "../lib/metrics";
import { isUpcoming } from "../lib/next-task";
import type { Habit } from "../types";

interface NextUpProps {
  store: HabitStore;
  habit: Habit;
  /** The day being logged (always today when this card shows). */
  day: string;
  /** Current HH:MM. */
  time: string;
}

export function NextUp({ store, habit, day, time }: NextUpProps) {
  const { data } = store;
  const upcoming = isUpcoming(habit, time);
  const unit = habit.unit ? ` ${habit.unit}` : "";

  let detail: string;
  if (habit.target !== null) detail = `${amountOn(data, habit, day)} of ${habit.target}${unit} so far`;
  else if (habit.frequency === "perWeek") detail = `${weekCount(data, habit, day)} of ${habit.timesPerWeek} this week`;
  else detail = describeFrequency(habit);

  const label = habit.target !== null ? `Log ${habit.target}${unit}` : "Mark done";

  function markDone() {
    if (habit.target === null) store.toggleDay(habit.id, day);
    else store.logAmount(habit.id, day, habit.target);
  }

  return (
    <section aria-labelledby="next-up-heading" className="flex flex-col gap-3 rounded-xl border border-primary/40 bg-card p-4 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1 space-y-1">
        <p id="next-up-heading" className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {upcoming ? "Up next" : "Still open"}
        </p>
        <p className="break-words text-lg font-semibold">{habit.name}</p>
        <p className="text-sm text-muted-foreground">
          {habit.time ? formatTime(habit.time) : "Any time"} · {detail}
        </p>
      </div>
      <Button type="button" onClick={markDone} className="h-11 w-full sm:w-auto md:h-9">
        <Check />
        {label}
      </Button>
    </section>
  );
}
