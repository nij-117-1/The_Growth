"use client";

/**
 * Calendar: one month at a time, Monday first. Each day shows how many open tasks are due on it.
 * Pick a day to see its tasks below the grid. Completed tasks stay off the calendar; the
 * Completed list keeps them.
 */
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { parseDateKey } from "../lib/dates";
import { openCountsByDay, monthWeeks, openTasksOn } from "../lib/views";
import type { Task } from "../types";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_FORMAT = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" });
const DAY_FORMAT = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" });

interface CalendarViewProps {
  tasks: Task[];
  /** Today as YYYY-MM-DD. Passed in so the view never reads the clock while rendering. */
  today: string;
  /** The picked day. The page holds it, so a task added here lands on that day. */
  selected: string;
  onSelect: (day: string) => void;
  onOpen: (id: string) => void;
  onToggle: (task: Task) => void;
}

export function CalendarView({ tasks, today, selected, onSelect, onOpen, onToggle }: CalendarViewProps) {
  const [shown, setShown] = useState(() => {
    const base = parseDateKey(selected);
    return { year: base.getFullYear(), month: base.getMonth() };
  });

  const weeks = monthWeeks(shown.year, shown.month);
  const counts = openCountsByDay(tasks);
  const dayTasks = openTasksOn(tasks, selected);
  const monthLabel = MONTH_FORMAT.format(new Date(shown.year, shown.month, 1));

  function moveMonth(delta: number) {
    const next = new Date(shown.year, shown.month + delta, 1);
    setShown({ year: next.getFullYear(), month: next.getMonth() });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold" aria-live="polite">
          {monthLabel}
        </h2>
        <div className="flex gap-1">
          <Button type="button" variant="outline" size="icon" className="size-11 md:size-9" onClick={() => moveMonth(-1)} aria-label="Previous month">
            <ChevronLeft aria-hidden />
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11 px-3 md:h-9"
            onClick={() => {
              setShown({ year: parseDateKey(today).getFullYear(), month: parseDateKey(today).getMonth() });
              onSelect(today);
            }}
          >
            Today
          </Button>
          <Button type="button" variant="outline" size="icon" className="size-11 md:size-9" onClick={() => moveMonth(1)} aria-label="Next month">
            <ChevronRight aria-hidden />
          </Button>
        </div>
      </div>

      <table className="w-full table-fixed border-separate border-spacing-1">
        <caption className="sr-only">Open tasks by day for {monthLabel}</caption>
        <thead>
          <tr>
            {WEEKDAYS.map((day) => (
              <th key={day} scope="col" className="text-xs font-medium text-muted-foreground">
                {day}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((day) => {
                const count = counts.get(day) ?? 0;
                const inMonth = day.slice(0, 7) === `${shown.year}-${String(shown.month + 1).padStart(2, "0")}`;
                const isSelected = day === selected;
                const date = parseDateKey(day);
                return (
                  <td key={day} className="p-0 align-top">
                    <button
                      type="button"
                      onClick={() => onSelect(day)}
                      aria-pressed={isSelected}
                      aria-label={`${DAY_FORMAT.format(date)}${count ? `, ${count} open ${count === 1 ? "task" : "tasks"}` : ""}`}
                      className={cn(
                        "flex min-h-11 w-full flex-col items-start justify-between rounded-md border p-1.5 text-left text-sm outline-none md:min-h-16",
                        "focus-visible:ring-2 focus-visible:ring-ring",
                        isSelected ? "border-ring bg-accent" : "border-transparent hover:bg-muted",
                        !inMonth && "text-muted-foreground/60",
                        day === today && "font-semibold text-primary",
                      )}
                    >
                      <span className="tabular-nums">{date.getDate()}</span>
                      {count > 0 && (
                        <span className="rounded-full bg-primary/15 px-1.5 text-xs tabular-nums text-primary">{count}</span>
                      )}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <section aria-labelledby="calendar-day" className="space-y-2">
        <h2 id="calendar-day" className="text-sm font-semibold">
          {DAY_FORMAT.format(parseDateKey(selected))}
        </h2>
        {dayTasks.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing due this day.</p>
        ) : (
          <ul className="divide-y divide-border rounded-md border border-border bg-card">
            {dayTasks.map((task) => (
              <li key={task.id} className="flex items-center gap-2 px-2">
                <Checkbox checked={false} onCheckedChange={() => onToggle(task)} aria-label={`Complete ${task.title}`} className="size-5 shrink-0" />
                <button
                  type="button"
                  onClick={() => onOpen(task.id)}
                  className="min-h-11 min-w-0 flex-1 truncate py-2 text-left text-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring md:min-h-9"
                >
                  {task.title}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
