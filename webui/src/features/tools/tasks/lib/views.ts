// src/features/tools/tasks/lib/views.ts
/**
 * Pure helpers for the Board and Calendar views: which column a task sits in, and how a
 * month is laid out as weeks of days. Client-safe and free of React, so it is tested in Node.
 */
import type { Task } from "../types";
import { addDays, dateKey, parseDateKey } from "./dates";
import { sortOpenTasks } from "./tasks";

export type BoardColumnId = "today" | "week" | "later" | "nodate";

export interface BoardColumn {
  id: BoardColumnId;
  label: string;
  tasks: Task[];
}

/** Board columns for open tasks: overdue and today together, the next 7 days, later, and no date. */
export function boardColumns(tasks: Task[], today: string): BoardColumn[] {
  const weekEnd = dateKey(addDays(parseDateKey(today), 7));
  const open = tasks.filter((task) => !task.completed);
  const columnOf = (task: Task): BoardColumnId => {
    if (task.dueDate === null) return "nodate";
    if (task.dueDate <= today) return "today";
    if (task.dueDate <= weekEnd) return "week";
    return "later";
  };
  const labels: Record<BoardColumnId, string> = {
    today: "Today and overdue",
    week: "Next 7 days",
    later: "Later",
    nodate: "No date",
  };
  return (["today", "week", "later", "nodate"] as BoardColumnId[]).map((id) => ({
    id,
    label: labels[id],
    tasks: sortOpenTasks(open.filter((task) => columnOf(task) === id)),
  }));
}

/**
 * The days of one month as weeks, Monday first. Each week has seven YYYY-MM-DD keys, including
 * the days from the neighbouring months that fill the first and last weeks.
 * month is 0 to 11, as in Date.
 */
export function monthWeeks(year: number, month: number): string[][] {
  const first = new Date(year, month, 1);
  // Monday is 0 in this grid: Sunday (0 in Date) becomes 6.
  const lead = (first.getDay() + 6) % 7;
  const start = addDays(first, -lead);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const total = Math.ceil((lead + daysInMonth) / 7) * 7;
  const keys = Array.from({ length: total }, (_, index) => dateKey(addDays(start, index)));
  const weeks: string[][] = [];
  for (let i = 0; i < keys.length; i += 7) weeks.push(keys.slice(i, i + 7));
  return weeks;
}

/** Open tasks due on one day, sorted as the open list is. */
export function openTasksOn(tasks: Task[], day: string): Task[] {
  return sortOpenTasks(tasks.filter((task) => !task.completed && task.dueDate === day));
}

/** How many open tasks fall on each day, keyed by YYYY-MM-DD. Days with none are absent. */
export function openCountsByDay(tasks: Task[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const task of tasks) {
    if (task.completed || task.dueDate === null) continue;
    counts.set(task.dueDate, (counts.get(task.dueDate) ?? 0) + 1);
  }
  return counts;
}
