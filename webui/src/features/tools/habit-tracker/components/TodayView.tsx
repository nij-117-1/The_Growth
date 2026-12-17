// src/features/tools/habit-tracker/components/TodayView.tsx
"use client";

import { Circle, CircleCheck, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { HabitStore } from "../hooks/useHabitStore";
import { activeHabits, amountOn, COLOR_CLASSES, describeFrequency, isDone, isScheduled } from "../lib/habits";
import { currentStreak } from "../lib/metrics";
import type { Habit, HabitData } from "../types";

interface TodayViewProps {
  store: HabitStore;
  today: string;
  onManage: () => void;
}

export function TodayView({ store, today, onManage }: TodayViewProps) {
  const data: HabitData = store.data;
  const habits = activeHabits(store.habits);
  const due = habits.filter((habit) => isScheduled(habit, today));
  const doneToday = due.filter((habit) => isDone(data, habit, today)).length;
  const allDone = due.length > 0 && doneToday === due.length;
  const summary =
    habits.length === 0 ? "No habits yet" : due.length === 0 ? "Nothing due today" : allDone ? "All done today" : "done today";

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-1 pt-6">
          <p
            aria-live="polite"
            aria-label={`${doneToday} of ${due.length} habits done today`}
            className="text-3xl font-semibold tabular-nums"
          >
            {doneToday} / {due.length}
          </p>
          <p className="text-sm text-muted-foreground">{summary}</p>
        </CardContent>
      </Card>

      {habits.length === 0 ? (
        <div className="space-y-3 rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          <p>Add your first habit, then log it each day to build your streak.</p>
          <Button type="button" onClick={onManage}>
            Add a habit
          </Button>
        </div>
      ) : (
        <ul className="grid gap-2 md:grid-cols-2 md:gap-3">
          {habits.map((habit) =>
            habit.target === null ? (
              <YesNoRow
                key={habit.id}
                habit={habit}
                done={isDone(data, habit, today)}
                scheduled={isScheduled(habit, today)}
                streak={currentStreak(data, habit, today)}
                onToggle={() => store.toggleDay(habit.id, today)}
              />
            ) : (
              <CountRow
                key={habit.id}
                habit={habit}
                amount={amountOn(data, habit, today)}
                done={isDone(data, habit, today)}
                scheduled={isScheduled(habit, today)}
                streak={currentStreak(data, habit, today)}
                onSet={(value) => store.logAmount(habit.id, today, value)}
              />
            ),
          )}
        </ul>
      )}

      {habits.length > 0 ? (
        <div className="text-center">
          <Button type="button" variant="link" onClick={onManage}>
            Edit or add habits
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function StreakText({ habit, streak }: { habit: Habit; streak: number }) {
  const unit = habit.frequency === "perWeek" ? "week" : "day";
  return (
    <span className="block text-sm text-muted-foreground">
      {streak > 0 ? `${streak} ${streak === 1 ? unit : `${unit}s`} in a row` : "No streak yet"}
    </span>
  );
}

function YesNoRow({
  habit,
  done,
  scheduled,
  streak,
  onToggle,
}: {
  habit: Habit;
  done: boolean;
  scheduled: boolean;
  streak: number;
  onToggle: () => void;
}) {
  const colors = COLOR_CLASSES[habit.color];
  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={done}
        aria-label={`${habit.name}: ${done ? "done, tap to undo" : "not done, tap to mark done"}`}
        className={cn(
          "flex min-h-16 w-full items-center gap-3 rounded-xl border bg-card p-3 text-left outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring",
          done ? "border-primary" : "border-border",
          !scheduled && "opacity-70",
        )}
      >
        <span className={cn("size-2.5 shrink-0 rounded-full", colors.bar)} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className={cn("block truncate font-semibold", done && "text-muted-foreground line-through")}>{habit.name}</span>
          <StreakText habit={habit} streak={streak} />
          {!scheduled ? <span className="block text-xs text-muted-foreground">Not due today · {describeFrequency(habit)}</span> : null}
        </span>
        {done ? (
          <CircleCheck className="size-7 shrink-0 text-primary" aria-hidden />
        ) : (
          <Circle className="size-7 shrink-0 text-muted-foreground" aria-hidden />
        )}
      </button>
    </li>
  );
}

function CountRow({
  habit,
  amount,
  done,
  scheduled,
  streak,
  onSet,
}: {
  habit: Habit;
  amount: number;
  done: boolean;
  scheduled: boolean;
  streak: number;
  onSet: (value: number) => void;
}) {
  const target = habit.target ?? 1;
  const colors = COLOR_CLASSES[habit.color];
  const percent = Math.min(100, Math.round((amount / target) * 100));
  const unit = habit.unit ? ` ${habit.unit}` : "";

  return (
    <li className={cn("space-y-3 rounded-xl border bg-card p-3", done ? "border-primary" : "border-border", !scheduled && "opacity-70")}>
      <div className="flex items-center gap-3">
        <span className={cn("size-2.5 shrink-0 rounded-full", colors.bar)} aria-hidden />
        <div className="min-w-0 flex-1">
          <p className={cn("truncate font-semibold", done && "text-muted-foreground line-through")}>{habit.name}</p>
          <StreakText habit={habit} streak={streak} />
        </div>
        <p className="text-sm font-medium tabular-nums" aria-live="polite">
          {amount} / {target}
          {unit}
        </p>
      </div>
      <div role="progressbar" aria-label={`${habit.name} progress`} aria-valuemin={0} aria-valuemax={target} aria-valuenow={Math.min(amount, target)} className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full transition-all", colors.bar)} style={{ width: `${percent}%` }} />
      </div>
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="icon" className="size-11 md:size-8" aria-label={`Remove one from ${habit.name}`} disabled={amount === 0} onClick={() => onSet(amount - 1)}>
          <Minus />
        </Button>
        <Input
          type="number"
          min={0}
          aria-label={`Amount for ${habit.name}${unit}`}
          value={amount}
          onChange={(event) => {
            if (event.target.value === "") return;
            const next = Number(event.target.value);
            if (Number.isFinite(next)) onSet(next);
          }}
          className="h-11 w-24 text-center md:h-8"
        />
        <Button type="button" variant="outline" size="icon" className="size-11 md:size-8" aria-label={`Add one to ${habit.name}`} onClick={() => onSet(amount + 1)}>
          <Plus />
        </Button>
        {done ? <span className="ml-auto text-sm font-medium text-primary">Target reached</span> : null}
      </div>
    </li>
  );
}
