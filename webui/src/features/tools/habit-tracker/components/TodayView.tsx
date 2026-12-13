// src/features/tools/habit-tracker/components/TodayView.tsx
"use client";

import { useState, type FormEvent } from "react";
import { Circle, CircleCheck, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { HabitStore } from "../hooks/useHabitStore";
import { currentStreak, isDone, MAX_HABITS, NAME_MAX } from "../lib/habits";
import type { Habit } from "../types";

interface TodayViewProps {
  store: HabitStore;
  today: string;
}

export function TodayView({ store, today }: TodayViewProps) {
  const doneToday = store.habits.filter((habit) => isDone(store.completions, today, habit.id)).length;
  const full = store.habits.length >= MAX_HABITS;
  const allDone = store.habits.length > 0 && doneToday === store.habits.length;
  const summary = store.habits.length === 0 ? "No habits yet" : allDone ? "All done today" : "done today";

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-1 pt-6">
          <p
            aria-live="polite"
            aria-label={`${doneToday} of ${store.habits.length} habits done today`}
            className="text-3xl font-semibold tabular-nums"
          >
            {doneToday} / {store.habits.length}
          </p>
          <p className="text-sm text-muted-foreground">{summary}</p>
        </CardContent>
      </Card>

      <AddHabitForm onAdd={store.addHabit} disabled={full} />

      {store.habits.length > 0 ? (
        <ul className="grid gap-3 md:grid-cols-2">
          {store.habits.map((habit) => (
            <HabitRow
              key={habit.id}
              habit={habit}
              done={isDone(store.completions, today, habit.id)}
              streak={currentStreak(store.completions, habit.id, today)}
              onToggle={() => store.toggleDay(habit.id, today)}
            />
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function AddHabitForm({ onAdd, disabled }: { onAdd: (name: string) => void; disabled: boolean }) {
  const [name, setName] = useState("");
  const canAdd = name.trim().length > 0 && !disabled;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canAdd) return;
    onAdd(name.trim().slice(0, NAME_MAX));
    setName("");
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex-1 space-y-2">
        <Label htmlFor="habit-name">New habit</Label>
        <Input
          id="habit-name"
          placeholder="e.g. Drink water"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={NAME_MAX}
          disabled={disabled}
        />
      </div>
      <Button type="submit" disabled={!canAdd}>
        <Plus />
        {disabled ? `Limit of ${MAX_HABITS} habits reached` : "Add habit"}
      </Button>
    </form>
  );
}

function HabitRow({
  habit,
  done,
  streak,
  onToggle,
}: {
  habit: Habit;
  done: boolean;
  streak: number;
  onToggle: () => void;
}) {
  return (
    <li
      className={cn(
        "flex items-center gap-3 rounded-xl border bg-card p-3",
        done ? "border-primary" : "border-border",
      )}
    >
      <div className="min-w-0 flex-1">
        <p className={cn("truncate font-semibold", done && "text-muted-foreground line-through")}>{habit.name}</p>
        <p className="text-sm text-muted-foreground">{streak > 0 ? `${streak} day streak` : "No streak yet"}</p>
      </div>
      <Button
        type="button"
        variant="ghost"
        className="size-11 rounded-full"
        onClick={onToggle}
        aria-pressed={done}
        aria-label={done ? `Mark ${habit.name} not done` : `Mark ${habit.name} done`}
      >
        {done ? <CircleCheck className="size-6 text-primary" /> : <Circle className="size-6 text-muted-foreground" />}
      </Button>
    </li>
  );
}
