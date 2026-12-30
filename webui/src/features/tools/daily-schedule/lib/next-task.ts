// src/features/tools/daily-schedule/lib/next-task.ts
/** Pure rule for the "next task" card on Today. */
import type { Habit, HabitData } from "../types";
import { isDone } from "./habits";

/**
 * The task to do next on a day: the earliest open task with a time (whether that time is still
 * ahead or has already passed, so a missed one is not hidden), else the first open "any time" task.
 * Tasks already done are skipped. Returns undefined when nothing is open.
 */
export function nextOpenTask(candidates: Habit[], data: HabitData, day: string): Habit | undefined {
  const open = candidates
    .filter((habit) => !isDone(data, habit, day))
    .sort((a, b) => (a.time ?? "99:99").localeCompare(b.time ?? "99:99"));
  return open.find((habit) => habit.time !== null) ?? open[0];
}

/** True when the task's time is still ahead of the given HH:MM clock. */
export function isUpcoming(habit: Habit, time: string): boolean {
  return habit.time !== null && habit.time > time;
}
