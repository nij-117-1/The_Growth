/** How a list is presented: date groups, today's progress, and pasted lists. Pure functions only. */
import type { Task, TaskView } from "../types";
import { addDays, dateKey, parseDateKey } from "./dates";
import { formatDateKey } from "./tasks";

export interface TaskGroup {
  key: string;
  /** Null when the list is not split, so no heading is shown. */
  label: string | null;
  tasks: Task[];
  /** The heading already names the due date, so rows do not repeat it. */
  hideDate: boolean;
}

function byKey(tasks: Task[], keyOf: (task: Task) => string): [string, Task[]][] {
  const groups = new Map<string, Task[]>();
  for (const task of tasks) {
    const key = keyOf(task);
    const list = groups.get(key);
    if (list) list.push(task);
    else groups.set(key, [task]);
  }
  return [...groups];
}

/**
 * Splits an already sorted view into dated sections: Today becomes Overdue and Today,
 * Upcoming one section per day, and Completed one per day finished. Inbox stays whole.
 */
export function groupTasks(tasks: Task[], view: TaskView, today: string): TaskGroup[] {
  if (tasks.length === 0) return [];
  if (view === "today") {
    const overdue = tasks.filter((task) => task.dueDate !== null && task.dueDate < today);
    const due = tasks.filter((task) => !overdue.includes(task));
    return [
      { key: "overdue", label: "Overdue", tasks: overdue, hideDate: false },
      { key: "today", label: "Today", tasks: due, hideDate: true },
    ].filter((group) => group.tasks.length > 0);
  }
  if (view === "upcoming") {
    const tomorrow = dateKey(addDays(parseDateKey(today), 1));
    return byKey(tasks, (task) => task.dueDate ?? "").map(([key, list]) => ({
      key,
      label: key === tomorrow ? "Tomorrow" : formatDateKey(key),
      tasks: list,
      hideDate: true,
    }));
  }
  if (view === "completed") {
    const yesterday = dateKey(addDays(parseDateKey(today), -1));
    return byKey(tasks, (task) => (task.completedAt ? dateKey(new Date(task.completedAt)) : "")).map(([key, list]) => ({
      key: key || "earlier",
      label: !key ? "Earlier" : key === today ? "Today" : key === yesterday ? "Yesterday" : formatDateKey(key),
      tasks: list,
      hideDate: false,
    }));
  }
  return [{ key: "all", label: null, tasks, hideDate: false }];
}

/** Tasks finished today. A repeating task stays open, so its last finished round counts. */
export function finishedToday(tasks: Task[], today: string): number {
  return tasks.filter((task) => {
    const stamp = task.completed ? task.completedAt : task.lastDoneAt;
    return Boolean(stamp) && dateKey(new Date(stamp as string)) === today;
  }).length;
}

/** Open tasks due on one day (YYYY-MM-DD). Used for "what is set for tomorrow". */
export function openDueOn(tasks: Task[], day: string): number {
  return tasks.filter((task) => !task.completed && task.dueDate === day).length;
}

/** Most lines one paste can add at once. */
export const MAX_PASTED_TASKS = 50;

const LIST_MARKER = /^(?:[-*+•]\s+|\d{1,3}[.)]\s+)?(?:\[[ xX]?\]\s+)?/;

/** The task lines in pasted text, without bullets, numbers, or checkboxes. Ticked lines are left out. */
export function splitPastedList(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => !/^(?:[-*+]\s+)?\[[xX]\]/.test(line))
    .map((line) => line.replace(LIST_MARKER, "").trim())
    .filter(Boolean);
}
