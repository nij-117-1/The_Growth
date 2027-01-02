/** One habit on one day: a single tap marks it done, and counted habits can also be stepped or typed. */
"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Circle, CircleCheck, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { HabitStore } from "../hooks/useHabitStore";
import { amountOn, COLOR_CLASSES, describeFrequency, formatTime, isDone, isScheduled, linkLabel, missedTwice } from "../lib/habits";
import { currentStreak, longestStreak, weekCount } from "../lib/metrics";
import type { Habit } from "../types";
import { HabitForm } from "./HabitForm";

interface HabitRowProps {
  store: HabitStore;
  habit: Habit;
  /** The day being logged. */
  day: string;
  isToday: boolean;
  /** "open": its time has passed today and it is not done. "next": the next one coming up. */
  timing?: "open" | "next";
}

export function HabitRow({ store, habit, day, isToday, timing }: HabitRowProps) {
  const { data } = store;
  const done = isDone(data, habit, day);
  const amount = amountOn(data, habit, day);
  const target = habit.target;
  const colors = COLOR_CLASSES[habit.color];
  const unit = habit.unit ? ` ${habit.unit}` : "";
  // The partial amount before a one-tap completion, so that undo gives it back.
  const before = useRef<Record<string, number>>({});
  const [easing, setEasing] = useState(false);

  function toggle() {
    if (target === null) return store.toggleDay(habit.id, day);
    if (done) return store.logAmount(habit.id, day, before.current[day] ?? 0);
    before.current[day] = amount;
    store.logAmount(habit.id, day, target);
  }

  return (
    <li className={cn("rounded-xl border bg-card", done ? "border-primary" : "border-border")}>
      <button
        type="button"
        onClick={toggle}
        aria-pressed={done}
        aria-label={`${habit.name}, ${habit.time ? formatTime(habit.time) : "any time"}${timing === "next" ? ", up next" : timing === "open" ? ", still open" : ""}: ${done ? "done, tap to undo" : "tap to mark done"}`}
        className="flex min-h-16 w-full items-center gap-3 rounded-xl p-3 text-left outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
      >
        {done ? (
          <CircleCheck className="size-7 shrink-0 text-primary" aria-hidden />
        ) : (
          <Circle className="size-7 shrink-0 text-muted-foreground" aria-hidden />
        )}
        <span className="w-16 shrink-0 text-sm font-medium tabular-nums">
          {habit.time ? formatTime(habit.time) : <span className="text-muted-foreground">Any time</span>}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{habit.name}</span>
          <span className="block text-sm text-muted-foreground">
            <Progress store={store} habit={habit} day={day} isToday={isToday} />
          </span>
        </span>
        {timing ? (
          <span
            className={cn(
              "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
              timing === "next" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
            )}
          >
            {timing === "next" ? "Up next" : "Still open"}
          </span>
        ) : null}
        <span className={cn("size-2.5 shrink-0 rounded-full", colors.bar)} aria-hidden />
      </button>

      {habit.cue || habit.tiny || habit.why ? (
        <div className="space-y-0.5 break-words px-3 pb-2 text-sm text-muted-foreground">
          {habit.cue ? <p>After I {habit.cue}</p> : null}
          {habit.tiny && !done ? <p>Short on time? “{habit.tiny}” counts.</p> : null}
          {habit.why ? <p>Why: {habit.why}</p> : null}
        </div>
      ) : null}

      {/* Outside the toggle button above, because a link cannot sit inside a button. */}
      {habit.link ? (
        <p className="px-3 pb-2 text-sm">
          <Link href={habit.link} className="inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring md:min-h-8">
            Open {linkLabel(habit.link)}
          </Link>
        </p>
      ) : null}

      {isToday && !done && missedTwice(data, habit, day) ? (
        <details className="px-3 pb-2" onToggle={(event) => setEasing(event.currentTarget.open)}>
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">Missed a couple of times. Make it easier?</summary>
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Make it smaller, move the time, or pause it. All three are fine. You can restore a paused task under Manage.</p>
            <Button type="button" variant="outline" className="h-11 md:h-9" onClick={() => store.setArchived(habit.id, true)}>
              Pause this task
            </Button>
            {easing ? <HabitForm initial={habit} sections={store.sections} onSave={(input) => store.updateHabit(habit.id, input)} /> : null}
          </div>
        </details>
      ) : null}

      {target !== null ? (
        <div className="space-y-2 px-3 pb-3">
          <div
            role="progressbar"
            aria-label={`${habit.name} progress`}
            aria-valuemin={0}
            aria-valuemax={target}
            aria-valuenow={Math.min(amount, target)}
            className="h-2 w-full overflow-hidden rounded-full bg-muted"
          >
            <div
              className={cn("h-full rounded-full transition-all motion-reduce:transition-none", colors.bar)}
              style={{ width: `${Math.min(100, (amount / target) * 100)}%` }}
            />
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="icon" className="size-11 md:size-9" aria-label={`Remove one from ${habit.name}`} disabled={amount === 0} onClick={() => store.logAmount(habit.id, day, amount - 1)}>
              <Minus />
            </Button>
            <AmountInput
              key={`${day}-${amount}`}
              amount={amount}
              label={`Amount for ${habit.name}${unit}`}
              onSet={(value) => store.logAmount(habit.id, day, value)}
            />
            <Button type="button" variant="outline" size="icon" className="size-11 md:size-9" aria-label={`Add one to ${habit.name}`} onClick={() => store.logAmount(habit.id, day, amount + 1)}>
              <Plus />
            </Button>
            <span className="min-w-0 truncate text-sm text-muted-foreground" role="status">
              of {target}
              {unit}
            </span>
          </div>
        </div>
      ) : null}
    </li>
  );
}

/** Encouraging, factual progress: a live streak, the week's count, or an invitation. Never a reproach. */
function Progress({ store, habit, day, isToday }: HabitRowProps) {
  const { data } = store;
  if (!isScheduled(habit, day)) return <>Not due · {describeFrequency(habit)}</>;

  const weekly = habit.frequency === "perWeek";
  // A past day is being filled in, so streak talk about "today" would mislead.
  if (weekly) {
    const count = weekCount(data, habit, day);
    const streak = isToday ? currentStreak(data, habit, day) : 0;
    return (
      <>
        {count} of {habit.timesPerWeek} this week{count >= habit.timesPerWeek ? " · goal met" : ""}
        {streak > 1 ? ` · ${streak} weeks in a row` : ""}
      </>
    );
  }
  if (!isToday) return <>{isDone(data, habit, day) ? "Done" : "Not logged"}</>;

  const streak = currentStreak(data, habit, day);
  if (streak > 0) {
    const text = `${streak} ${streak === 1 ? "day" : "days"} in a row`;
    return <>{isDone(data, habit, day) ? text : `${text} · keep it going`}</>;
  }
  const best = longestStreak(data, habit, day);
  return <>{best > 1 ? `Fresh start · your best is ${best} days` : "Today can be day one"}</>;
}

/** Saves on blur or Enter rather than on each keystroke, and allows clearing while typing. */
function AmountInput({ amount, label, onSet }: { amount: number; label: string; onSet: (value: number) => void }) {
  const [draft, setDraft] = useState(String(amount));

  function save() {
    const next = Number(draft);
    if (draft.trim() === "" || !Number.isFinite(next) || next < 0) setDraft(String(amount));
    else if (next !== amount) onSet(next);
  }

  return (
    <Input
      type="number"
      inputMode="numeric"
      min={0}
      aria-label={label}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={save}
      onKeyDown={(event) => {
        if (event.key === "Enter") save();
      }}
      className="h-11 w-20 text-center md:h-9"
    />
  );
}
