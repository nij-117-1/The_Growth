/**
 * Gathers the Focus dashboard. Read-only. The username must come from validateIdentity().
 * A failed read becomes null, so the page can say so instead of showing a false zero.
 */
import "server-only";
import { readSharedGoal } from "@/features/goal/lib/goal";
import { loadGrowth } from "@/features/growth/lib/data";
import { isReviewDue } from "@/features/growth/lib/reviews";
import { sessionSteps } from "@/features/gym/practice/lib/session";
import { readPracticeLog } from "@/features/gym/practice/lib/store";
import { activePath } from "@/features/path/lib/paths";
import { readPaths } from "@/features/path/lib/store";
import { readToday } from "@/features/path/today/lib/store";
import { loadDashboardTasks } from "@/features/promise-land/lib/dashboard-data";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { isOverdue } from "@/features/tools/tasks/lib/tasks";
import type { TodaySignals } from "./today";

async function safe<T>(label: string, read: () => Promise<T>): Promise<T | null> {
  try {
    return await read();
  } catch (error) {
    console.error(`[today] Could not read ${label}:`, error);
    return null;
  }
}

export async function loadToday(username: string, now: Date) {
  const today = dateKey(now);
  const [growth, goal, tasks, path, log] = await Promise.all([
    safe("progress", () => loadGrowth(username, now)),
    // Wrapped, so "no goal" (null) differs from "could not be read" (outer null).
    safe("goal", async () => ({ value: await readSharedGoal(username) })),
    safe("tasks", async () => (await loadDashboardTasks(username, Number.MAX_SAFE_INTEGER)).items),
    safe("path", async (): Promise<TodaySignals["path"]> => {
      const active = activePath(await readPaths(username));
      if (!active) return "none";
      const saved = await readToday(username);
      return { done: saved.done.some((item) => item.date === today && item.pathId === active.id) };
    }),
    safe("practice log", () => readPracticeLog(username)),
  ]);

  const memory = growth?.memory ?? null;
  const questions = growth?.questionsDue ?? null;
  const dueReviews = { count: (memory?.dueNow ?? 0) + (questions ?? 0), complete: memory !== null && questions !== null };
  const practice = growth?.practice ?? null;
  const reviews = growth?.reviews ?? null;

  const signals: TodaySignals = {
    overdueTasks: tasks && tasks.filter((task) => isOverdue(task, today)).length,
    todayTasks: tasks && tasks.filter((task) => task.dueDate === today).length,
    dueReviews,
    habits: growth?.habits?.today ?? null,
    path,
    // Reviews have their own row, so only the two exercises count here.
    gym: log && { left: sessionSteps(log, null, today).filter((step) => step.id !== "review" && !step.done) },
    goals: growth?.goals ? { open: growth.goals.open.length, overdue: growth.goals.overdue } : null,
    weeklyReviewDue: reviews && isReviewDue(reviews, now),
    practiceMinutesLast7Days: practice?.lastSessionAt && !growth?.loggedThisWeek ? practice.totalMinutesLast7Days : null,
    nextMilestoneTitle: growth?.milestones?.nextMilestoneTitle ?? null,
  };

  const week = [
    growth?.gym ? `Mind Gym on ${growth.gym.days} ${growth.gym.days === 1 ? "day" : "days"}` : "Mind Gym not loaded",
    growth?.tasks ? `${growth.tasks.doneLast7Days} ${growth.tasks.doneLast7Days === 1 ? "task" : "tasks"} done` : "tasks not loaded",
    growth?.habits ? growth.habits.week.scheduled > 0 && `habits ${growth.habits.week.done} of ${growth.habits.week.scheduled}` : "habits not loaded",
  ].filter((part): part is string => Boolean(part));

  return { signals, goal, week: week.join(" · ") };
}
