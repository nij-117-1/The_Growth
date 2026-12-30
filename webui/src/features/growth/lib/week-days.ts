// src/features/growth/lib/week-days.ts
/**
 * Reads what was finished on each of the last seven days for the This week strip. Read-only.
 * The username must come from validateIdentity(). Each source is read on its own: an
 * unreadable one is left out and named, never shown as a false zero.
 */
import "server-only";
import { readAttempts } from "@/features/gym/lib/store";
import { practiceDay } from "@/features/gym/practice/lib/session";
import { readPracticeLog } from "@/features/gym/practice/lib/store";
import { activeHabits, HABIT_NAMESPACE, normalizeHabitData } from "@/features/tools/daily-schedule/lib/habits";
import { dayScore } from "@/features/tools/daily-schedule/lib/metrics";
import { addDays, dateKey } from "@/features/tools/tasks/lib/dates";
import { normalizeTasks } from "@/features/tools/tasks/lib/tasks";
import { readUserData } from "@/features/user-data/lib/user-data-store";
import { buildWeekStrip, countBy, distinctDays, type WeekStrip } from "./week-strip";

async function safe<T>(label: string, read: () => Promise<T>): Promise<T | null> {
  try {
    return await read();
  } catch (error) {
    console.error(`[growth] Could not read ${label}:`, error);
    return null;
  }
}

/** The seven day keys ending today, oldest first. */
export function lastWeekDays(now: Date): string[] {
  return Array.from({ length: 7 }, (_, index) => dateKey(addDays(now, index - 6)));
}

export async function loadWeekStrip(username: string, now: Date): Promise<WeekStrip> {
  const days = lastWeekDays(now);
  const since = days[0];

  const [habits, tasks, practice] = await Promise.all([
    safe("habits this week", async () => {
      const data = normalizeHabitData(await readUserData<unknown>(username, HABIT_NAMESPACE, null));
      const list = activeHabits(data.habits);
      return Object.fromEntries(days.map((day) => [day, dayScore(data, list, day).done]));
    }),
    safe("tasks this week", async () => {
      const stored = await readUserData<{ tasks?: unknown }>(username, "tasks", {});
      const keys: string[] = [];
      for (const task of normalizeTasks(stored.tasks)) {
        const done = task.completedAt ?? task.lastDoneAt;
        if (!done) continue;
        const day = dateKey(new Date(done));
        if (day >= since && days.includes(day)) keys.push(day);
      }
      return countBy(keys);
    }),
    safe("practice this week", async () => {
      const [attempts, log] = await Promise.all([readAttempts(username), readPracticeLog(username)]);
      const keys = [...attempts.map((attempt) => dateKey(new Date(attempt.createdAt))), ...log.map(practiceDay)];
      return distinctDays(keys.filter((day) => day >= since && days.includes(day)));
    }),
  ]);

  return buildWeekStrip({ days, habits, tasks, practice });
}
