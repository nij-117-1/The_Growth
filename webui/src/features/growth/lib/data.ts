// src/features/growth/lib/data.ts
/**
 * Gathers what My Growth and Weekly Review show. Read-only. The username must come from
 * validateIdentity(). Each source is read on its own: a failed one becomes null, so the
 * page can say so instead of showing a false zero.
 */
import "server-only";
import { readActivity } from "@/features/activity-log/lib/store";
import { readAttempts } from "@/features/gym/lib/store";
import { practiceDay } from "@/features/gym/practice/lib/session";
import { readPracticeLog } from "@/features/gym/practice/lib/store";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { getMemorySummary } from "@/features/learning/memory-revision/lib/summary";
import { listQuestions } from "@/features/learning/memory-questions/lib/db";
import { isDue } from "@/features/learning/memory-questions/lib/review";
import { getMilestonesSummary } from "@/features/learning/milestones/lib/summary";
import { getPracticeSummary } from "@/features/practice/practice-log/lib/summary";
import { getVisualFeedbackSummary } from "@/features/practice/visual-feedback/lib/summary";
import { activePath } from "@/features/path/lib/paths";
import { readPaths } from "@/features/path/lib/store";
import { readToday } from "@/features/path/today/lib/store";
import { loadDashboardPromises } from "@/features/promise-land/lib/dashboard-data";
import { activeHabits, HABIT_NAMESPACE, normalizeHabitData } from "@/features/tools/daily-schedule/lib/habits";
import { dayScore } from "@/features/tools/daily-schedule/lib/metrics";
import { addDays, dateKey } from "@/features/tools/tasks/lib/dates";
import { isOverdue, normalizeTasks } from "@/features/tools/tasks/lib/tasks";
import { readUserData } from "@/features/user-data/lib/user-data-store";
import { lastSevenDays as rollingWeek, pathLink, sessionsIn } from "./links";
import { normalizeReviews, REVIEW_NAMESPACE } from "./reviews";

async function safe<T>(label: string, read: () => Promise<T>): Promise<T | null> {
  try {
    return await read();
  } catch (error) {
    console.error(`[growth] Could not read ${label}:`, error);
    return null;
  }
}

export async function loadReviews(username: string) {
  return normalizeReviews(await readUserData<unknown>(username, REVIEW_NAMESPACE, []));
}

export async function loadGrowth(username: string, now: Date) {
  const scope = await getMasterSubjectScope(username);
  const today = dateKey(now);
  const lastSevenDays = Array.from({ length: 7 }, (_, index) => dateKey(addDays(now, -index)));

  const [memory, questionsDue, practice, milestones, feedback, goals, tasks, habits, reviews, gym, path, activity] = await Promise.all([
    safe("memory sets", () => getMemorySummary(username, scope, now)),
    safe("question bank", async () => (await listQuestions(username, scope)).filter((q) => isDue(q, now)).length),
    safe("practice", () => getPracticeSummary(username, scope)),
    safe("milestones", () => getMilestonesSummary(username, scope)),
    safe("visual feedback", () => getVisualFeedbackSummary(username, scope)),
    safe("goals", async () => {
      const { open, doneCount } = await loadDashboardPromises(username);
      return { open, doneCount, overdue: open.filter((item) => item.dueDate !== null && item.dueDate < today).length };
    }),
    safe("tasks", async () => {
      const stored = await readUserData<{ tasks?: unknown }>(username, "tasks", {});
      const all = normalizeTasks(stored.tasks);
      const since = lastSevenDays[6];
      return {
        overdue: all.filter((task) => !task.completed && isOverdue(task, today)).length,
        doneLast7Days: all.filter((task) => {
          const done = task.completedAt ?? task.lastDoneAt;
          return done ? dateKey(new Date(done)) >= since : false;
        }).length,
      };
    }),
    safe("habits", async () => {
      const data = normalizeHabitData(await readUserData<unknown>(username, HABIT_NAMESPACE, null));
      const list = activeHabits(data.habits);
      const scores = lastSevenDays.map((day) => dayScore(data, list, day));
      return {
        today: scores[0],
        week: scores.reduce((sum, score) => ({ done: sum.done + score.done, scheduled: sum.scheduled + score.scheduled }), {
          done: 0,
          scheduled: 0,
        }),
      };
    }),
    safe("weekly reviews", () => loadReviews(username)),
    safe("mind gym", async () => {
      const [attempts, log] = await Promise.all([readAttempts(username), readPracticeLog(username)]);
      const recent = (days: string[]) => days.filter((day) => day >= lastSevenDays[6]);
      const saved = recent(attempts.map((attempt) => dateKey(new Date(attempt.createdAt))));
      return { attempts: saved.length, days: new Set([...saved, ...recent(log.map(practiceDay))]).size };
    }),
    safe("My Path", async () => {
      const [paths, done] = await Promise.all([readPaths(username), readToday(username)]);
      const active = activePath(paths);
      if (!active) return { active: null, sessionsLast7Days: 0 };
      const own = done.done.filter((entry) => entry.pathId === active.id);
      return { active: pathLink(active), sessionsLast7Days: sessionsIn(own, rollingWeek(now)).sessions };
    }),
    safe("activity log", () => readActivity(username)),
  ]);

  const loggedThisWeek = activity?.some((entry) => entry.day >= lastSevenDays[6]) ?? false;

  return { loggedThisWeek, subject: scope.subject?.name ?? null, memory, questionsDue, practice, milestones, feedback, goals, tasks, habits, reviews, gym, path };
}

export type GrowthData = Awaited<ReturnType<typeof loadGrowth>>;
