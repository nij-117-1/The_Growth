// src/features/tools/daily-schedule/components/WeekView.tsx
/**
 * Week view. Opens with one sentence on the week, then "Fix these" for the tasks that are falling
 * behind, then a grid: one row per task, one column per day, grouped by section. Read-only; each
 * task name opens its detail page.
 */
"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { parseDateKey } from "../lib/dates";
import { activeHabits, COLOR_CLASSES } from "../lib/habits";
import { groupBySection } from "../lib/sections";
import { weekDays, weekRow, weekSummary, WEEK_DAYS, type CellState, type WeekRow } from "../lib/week";
import { habitViewHref } from "../lib/views";
import type { HabitColor, HabitData } from "../types";

// Adopted design (design-lab, 2027-01-02). Differs on purpose: one week grid (tasks by day) replaces the trend chart, heatmap and per-task list, and a "Fix these" list sits above it. Uses the section grouping from Today.

interface WeekViewProps {
  data: HabitData;
  today: string;
}

const STATE_TEXT: Record<CellState, string> = {
  done: "done",
  missed: "missed",
  pending: "due today, not done yet",
  open: "open this week",
  off: "not due",
  before: "not tracked yet",
};

function weekdayShort(day: string): string {
  return parseDateKey(day).toLocaleDateString(undefined, { weekday: "short" });
}

function dayLong(day: string): string {
  return parseDateKey(day).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
}

function rateText(row: WeekRow): string {
  if (row.rate === null) return "Not judged yet";
  return `${row.rate}% · ${row.met} of ${row.total} ${row.habit.frequency === "perWeek" ? "weeks" : "days"}`;
}

/** One cell. The shape differs by state as well as the colour, so it reads without colour. */
function Mark({ state, color }: { state: CellState; color: HabitColor }) {
  const shape: Record<CellState, string> = {
    done: cn("size-5 rounded-full", COLOR_CLASSES[color].bar),
    missed: "size-5 rounded-full border-2 border-muted-foreground/60",
    pending: "size-5 rounded-full border-2 border-dashed border-primary",
    open: "size-2 rounded-full bg-muted-foreground/40",
    off: "h-0.5 w-3 rounded-full bg-border",
    before: "",
  };
  return (
    <span role="img" aria-label={STATE_TEXT[state]} className="flex h-6 items-center justify-center">
      <span aria-hidden className={cn("block", shape[state])} />
    </span>
  );
}

export function WeekView({ data, today }: WeekViewProps) {
  const habits = useMemo(() => activeHabits(data.habits), [data.habits]);
  const rows = useMemo(() => habits.map((habit) => weekRow(data, habit, today)), [data, habits, today]);
  const rowById = useMemo(() => new Map(rows.map((row) => [row.habit.id, row])), [rows]);
  const summary = useMemo(() => weekSummary(rows), [rows]);
  const groups = useMemo(() => groupBySection(habits, data.sections), [habits, data.sections]);
  const days = useMemo(() => weekDays(today, WEEK_DAYS), [today]);

  if (habits.length === 0) {
    return (
      <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
        No active tasks yet. Add one in{" "}
        <Link href={habitViewHref("manage")} className="underline">
          Manage
        </Link>{" "}
        (for example “Drink water”), and this week will fill in.
      </p>
    );
  }

  const sentence =
    summary.percent === null
      ? "Nothing to judge yet. Tasks count once their first day has passed."
      : `You finished ${summary.percent}% of this week's tasks.${
          summary.behind.length > 0
            ? ` Behind: ${summary.behind.map((row) => row.habit.name).join(", ")}.`
            : " Nothing is behind."
        }`;

  return (
    <div className="space-y-5">
      <p className="text-base font-medium" role="status">
        {sentence}
      </p>

      {summary.behind.length > 0 ? (
        <section aria-labelledby="fix-heading" className="space-y-2">
          <h3 id="fix-heading" className="text-sm font-semibold">
            Fix these
          </h3>
          <ul className="grid gap-2 md:grid-cols-3">
            {summary.behind.map((row) => (
              <li key={row.habit.id}>
                <Link
                  href={`/tasks/daily-schedule/${row.habit.id}`}
                  className="flex min-h-11 flex-col gap-0.5 rounded-xl border bg-card p-3 outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="truncate font-medium">{row.habit.name}</span>
                  <span className="text-sm text-muted-foreground">
                    Missed {row.total - row.met} of {row.total}. Make it smaller or move its time.
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <Card>
        <CardContent className="px-2 sm:px-4">
          <table className="w-full table-fixed border-separate border-spacing-y-0 text-sm">
            <caption className="sr-only">
              Each task for the last {WEEK_DAYS} days, oldest day first. Filled means done, a hollow ring means missed, a
              dashed ring means due today and not done yet.
            </caption>
            <thead>
              <tr>
                <th scope="col" className="py-2 text-left text-xs font-medium text-muted-foreground">
                  Task
                </th>
                {days.map((day) => (
                  <th
                    key={day}
                    scope="col"
                    aria-current={day === today ? "date" : undefined}
                    className={cn(
                      "w-9 py-2 text-center text-xs font-normal text-muted-foreground sm:w-11",
                      day === today && "font-semibold text-foreground",
                    )}
                  >
                    <abbr title={dayLong(day)} className="no-underline">
                      {weekdayShort(day)}
                    </abbr>
                    <span className="block tabular-nums">{parseDateKey(day).getDate()}</span>
                  </th>
                ))}
              </tr>
            </thead>
            {groups.map((group) => (
              <tbody key={group.id ?? "anytime"}>
                <tr>
                  <th scope="rowgroup" colSpan={WEEK_DAYS + 1} className="pt-3 pb-1 text-left text-sm font-semibold">
                    {group.name}
                  </th>
                </tr>
                {group.habits.map((habit) => {
                  const row = rowById.get(habit.id);
                  if (!row) return null;
                  return (
                    <tr key={habit.id}>
                      <th scope="row" className="py-1 pr-2 text-left font-normal">
                        <Link
                          href={`/tasks/daily-schedule/${habit.id}`}
                          className="block truncate rounded-sm font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {habit.name}
                        </Link>
                        <span className="block truncate text-xs text-muted-foreground">
                          {rateText(row)} · streak {row.streak}
                        </span>
                      </th>
                      {row.cells.map((cell) => (
                        <td key={cell.day} className="p-0 text-center align-middle">
                          <Mark state={cell.state} color={habit.color} />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            ))}
          </table>

          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t pt-3 text-xs text-muted-foreground" aria-label="Key">
            {(["done", "missed", "pending", "open", "off"] as const).map((state) => (
              <li key={state} className="flex items-center gap-1.5">
                <Mark state={state} color="blue" />
                <span>{STATE_TEXT[state]}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
