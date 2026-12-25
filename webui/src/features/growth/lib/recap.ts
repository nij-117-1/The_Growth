/**
 * What happened in one week, for Weekly Review. Read-only; the username must come from
 * validateIdentity(). A source that cannot be read becomes null, never a false zero.
 */
import "server-only";
import { readAttempts } from "@/features/gym/lib/store";
import { practiceDay } from "@/features/gym/practice/lib/session";
import { readPracticeLog } from "@/features/gym/practice/lib/store";
import { readMilestones } from "@/features/learning/milestones/lib/store";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { activePath } from "@/features/path/lib/paths";
import { readPaths } from "@/features/path/lib/store";
import { readToday } from "@/features/path/today/lib/store";
import { normalizePromises, PROMISE_NAMESPACE } from "@/features/promise-land/lib/promises";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { readUserData } from "@/features/user-data/lib/user-data-store";
import { finishedIn, inRange, pathLink, sessionsIn, weekRange } from "./links";

async function safe<T>(label: string, read: () => Promise<T>): Promise<T | null> {
  try {
    return await read();
  } catch (error) {
    console.error(`[growth] Could not read ${label}:`, error);
    return null;
  }
}

export async function loadWeekRecap(username: string, week: string) {
  const range = weekRange(week);
  const [path, gymDays, milestones, goals] = await Promise.all([
    safe("My Path", async () => {
      const [paths, today] = await Promise.all([readPaths(username), readToday(username)]);
      const active = activePath(paths);
      // Sessions count for every path; checkpoint totals are the active one's.
      return { active: active ? pathLink(active) : null, ...sessionsIn(today.done, range) };
    }),
    safe("mind gym", async () => {
      const [attempts, log] = await Promise.all([readAttempts(username), readPracticeLog(username)]);
      const days = [...attempts.map((attempt) => dateKey(new Date(attempt.createdAt))), ...log.map(practiceDay)];
      return new Set(days.filter((day) => inRange(day, range))).size;
    }),
    safe("milestones", async () => {
      const list = await readMilestones(username, await getMasterSubjectScope(username));
      return finishedIn(list, (item) => item.achievedAt, range).map((item) => item.title);
    }),
    safe("goals", async () => {
      const stored = await readUserData<{ items?: unknown }>(username, PROMISE_NAMESPACE, { items: [] });
      const done = normalizePromises(stored.items).filter((item) => item.completed);
      return finishedIn(done, (item) => item.completedAt, range).map((item) => item.text);
    }),
  ]);
  return { path, gymDays, milestones, goals };
}

export type WeekRecap = Awaited<ReturnType<typeof loadWeekRecap>>;
