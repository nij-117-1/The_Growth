/** Today tab: the next task up top, a one-tap check-in for each task, and Quick add. Any of the last six days can be filled in. */
"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { HabitStore } from "../hooks/useHabitStore";
import { addDays, dateKey, parseDateKey } from "../lib/dates";
import { activeHabits, describeFrequency, formatTime, isDone, isScheduled, sortByTime } from "../lib/habits";
import { dayScore, weekCount } from "../lib/metrics";
import { nextOpenTask } from "../lib/next-task";
import { groupBySection } from "../lib/sections";
import { STARTER_HABITS } from "../lib/starters";
import type { Habit, HabitData } from "../types";
import type { HabitDraft } from "./HabitForm";
import { HabitRow } from "./HabitRow";
import { NextUp } from "./NextUp";
import { QuickAdd } from "./QuickAdd";

interface TodayViewProps {
  store: HabitStore;
  today: string;
  /** Current HH:MM. */
  time: string;
  /** Opens the full form, carrying over whatever is typed in Quick add. */
  onAdd: (draft?: HabitDraft) => void;
}

/** A weekly habit whose goal is already met asks nothing more of this day. */
function isAskedFor(data: HabitData, habit: Habit, day: string): boolean {
  if (!isScheduled(habit, day)) return false;
  if (habit.frequency !== "perWeek" || isDone(data, habit, day)) return true;
  return weekCount(data, habit, day) < habit.timesPerWeek;
}

export function TodayView({ store, today, time, onAdd }: TodayViewProps) {
  const [daysAgo, setDaysAgo] = useState(0);
  const { data } = store;
  const habits = activeHabits(store.habits);

  if (habits.length === 0) return <Welcome store={store} onAdd={onAdd} />;

  const week = Array.from({ length: 7 }, (_, index) => dateKey(addDays(parseDateKey(today), index - 6)));
  const day = week[6 - daysAgo];
  const isToday = daysAgo === 0;
  const scheduled = sortByTime(habits.filter((habit) => isScheduled(habit, day)));
  const resting = sortByTime(habits.filter((habit) => !isScheduled(habit, day)));
  const asked = scheduled.filter((habit) => isAskedFor(data, habit, day));
  const done = asked.filter((habit) => isDone(data, habit, day)).length;
  const next = isToday ? nextOpenTask(asked, data, day) : undefined;

  function timing(habit: Habit): "open" | "next" | undefined {
    if (!isToday || habit.time === null || !asked.includes(habit) || isDone(data, habit, day)) return undefined;
    if (habit.time <= time) return "open";
    return habit.id === next?.id ? "next" : undefined;
  }

  const dayName = isToday
    ? "today"
    : parseDateKey(day).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });

  const headline =
    asked.length === 0
      ? "Nothing due. Enjoy the rest."
      : done === asked.length
        ? isToday
          ? "All done for today. Nice work."
          : "All done that day."
        : done > 0
          ? `${done} of ${asked.length} done. Every one counts.`
          : isToday
            ? "Tap a task when you have done it."
            : "Did some of these? Tap to fill them in.";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
      <div className="min-w-0 space-y-4">
        <div role="group" aria-label="Choose a day to log" className="grid max-w-md grid-cols-7 gap-1">
          {week.map((key, index) => {
            const date = parseDateKey(key);
            const score = dayScore(data, habits, key);
            const complete = score.scheduled > 0 && score.done === score.scheduled;
            const selected = key === day;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={selected}
                aria-label={`${index === 6 ? "Today" : date.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}${complete ? ", all done" : score.done > 0 ? ", partly done" : ""}`}
                onClick={() => setDaysAgo(6 - index)}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center rounded-lg border text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-muted/50",
                )}
              >
                <span className="text-muted-foreground">{date.toLocaleDateString(undefined, { weekday: "narrow" })}</span>
                <span className="text-sm font-semibold tabular-nums">{date.getDate()}</span>
                <span
                  aria-hidden
                  className={cn("size-1.5 rounded-full", complete ? "bg-primary" : score.done > 0 ? "bg-primary/40" : "bg-transparent")}
                />
              </button>
            );
          })}
        </div>

        <div className="space-y-2">
          <h2 className="text-base font-semibold" role="status">
            {headline}
          </h2>
          {!isToday ? <p className="text-sm text-muted-foreground">Logging {dayName}.</p> : null}
          {asked.length > 0 ? (
            <div
              role="progressbar"
              aria-label={`Tasks done ${dayName}`}
              aria-valuemin={0}
              aria-valuemax={asked.length}
              aria-valuenow={done}
              aria-valuetext={`${done} of ${asked.length}`}
              className="h-2 max-w-md overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-primary transition-all motion-reduce:transition-none"
                style={{ width: `${(done / asked.length) * 100}%` }}
              />
            </div>
          ) : null}
        </div>

        {next ? <NextUp store={store} habit={next} day={day} time={time} /> : null}

        {/* One column per section, so reading down the list follows the day. */}
        {groupBySection(scheduled, data.sections).map((group) => {
          const key = group.id ?? "anytime";
          const askedHere = group.habits.filter((habit) => asked.includes(habit));
          const doneHere = askedHere.filter((habit) => isDone(data, habit, day)).length;
          return (
            <section key={key} aria-labelledby={`section-${key}`} className="max-w-3xl space-y-2">
              <h3 id={`section-${key}`} className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm font-semibold">
                {group.name}
                {askedHere.length > 0 ? (
                  <span className="font-normal text-muted-foreground tabular-nums">
                    {doneHere} of {askedHere.length} done
                  </span>
                ) : null}
              </h3>
              <ul className="space-y-2">
                {group.habits.map((habit) => (
                  <HabitRow key={habit.id} store={store} habit={habit} day={day} isToday={isToday} timing={timing(habit)} />
                ))}
              </ul>
            </section>
          );
        })}

        {resting.length > 0 ? (
          <details>
            <summary className="flex min-h-11 cursor-pointer items-center rounded-md text-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
              Not due {isToday ? "today" : "that day"} ({resting.length})
            </summary>
            <ul className="max-w-3xl space-y-2">
              {resting.map((habit) => (
                <HabitRow key={habit.id} store={store} habit={habit} day={day} isToday={isToday} />
              ))}
            </ul>
          </details>
        ) : null}
      </div>

      <aside className="lg:sticky lg:top-4">
        <QuickAdd store={store} onMoreOptions={onAdd} />
      </aside>
    </div>
  );
}

function Welcome({ store, onAdd }: { store: HabitStore; onAdd: (draft?: HabitDraft) => void }) {
  return (
    <div className="space-y-4 rounded-xl border border-dashed p-5 sm:p-6">
      <div className="space-y-1">
        <h2 className="text-base font-semibold">Plan your day once, repeat it</h2>
        <p className="max-w-prose text-sm text-muted-foreground">
          Add what you do each day and when. The list starts fresh at midnight, and missed tasks are not carried over. Tap an example to begin:
        </p>
      </div>
      <ul className="grid gap-2 sm:grid-cols-3">
        {STARTER_HABITS.map((starter) => (
          <li key={starter.name}>
            <Button
              type="button"
              variant="outline"
              className="h-auto min-h-14 w-full flex-col items-start gap-0 whitespace-normal px-3 py-2 text-left"
              onClick={() => store.addHabit(starter)}
            >
              <span className="font-semibold">{starter.name}</span>
              <span className="text-xs font-normal text-muted-foreground">
                {describeFrequency(starter)}
                {starter.time ? ` · ${formatTime(starter.time)}` : ""}
                {starter.target !== null ? ` · ${starter.target} ${starter.unit}` : ""}
              </span>
            </Button>
          </li>
        ))}
      </ul>
      <Button type="button" className="h-11 md:h-8" onClick={() => onAdd()}>
        <Plus />
        Create my own task
      </Button>
    </div>
  );
}
