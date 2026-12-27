/** Pure rules for the Focus dashboard: what is on today's list, and the one best next step. No I/O. */
import { suggestSteps, type StepId } from "../../growth/lib/next-step";

/** Every null means "could not be read", which is never the same as zero. */
export interface TodaySignals {
  overdueTasks: number | null;
  todayTasks: number | null;
  /** `complete` is false when one of the review sources failed. */
  dueReviews: { count: number; complete: boolean };
  habits: { done: number; scheduled: number } | null;
  /** "none" when there is no My Path yet. */
  path: { done: boolean } | "none" | null;
  /** The Mind Gym exercises still to do today. */
  gym: { left: { title: string; href: string }[] } | null;
  goals: { open: number; overdue: number } | null;
  weeklyReviewDue: boolean | null;
  practiceMinutesLast7Days: number | null;
  nextMilestoneTitle: string | null;
}

export type TodayId = "tasks" | "review" | "path" | "gym" | "habits" | "weekly-review" | "goals";

export interface TodayItem {
  id: TodayId;
  /** "info" is worth seeing but asks for nothing today. */
  status: "todo" | "done" | "info" | "unknown";
  title: string;
  detail: string;
  href: string;
}

export interface NextStep {
  title: string;
  reason: string;
  href: string;
  action: string;
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

const unknown = (id: TodayId, title: string, href: string): TodayItem => ({ id, status: "unknown", title, detail: "Could not be loaded.", href });

export function buildToday(s: TodaySignals): { items: TodayItem[]; next: NextStep | null } {
  const habitsLeft = s.habits ? s.habits.scheduled - s.habits.done : 0;
  const steps = suggestSteps({
    overdueTasks: s.overdueTasks ?? 0,
    dueReviews: s.dueReviews.count,
    habitsLeft,
    overdueGoals: s.goals?.overdue ?? 0,
    openGoals: s.goals?.open ?? 1,
    practiceMinutesLast7Days: s.practiceMinutesLast7Days,
    nextMilestoneTitle: s.nextMilestoneTitle,
    weeklyReviewDue: s.weeklyReviewDue === true,
  });
  const step = (id: StepId) => steps.find((item) => item.id === id);
  // What the primary button says for each row that asks for something.
  const actions = new Map<TodayId, NextStep>();
  const items: TodayItem[] = [];
  const add = (item: TodayItem, action?: NextStep) => {
    items.push(item);
    if (item.status === "todo" && action) actions.set(item.id, action);
  };

  const tasks = (): void => {
    if (s.overdueTasks === null || s.todayTasks === null) return add(unknown("tasks", "Tasks", "/tasks"));
    if (s.overdueTasks + s.todayTasks === 0) return;
    const detail = [s.overdueTasks && `${s.overdueTasks} overdue`, s.todayTasks && `${s.todayTasks} due today`].filter(Boolean).join(", ");
    add(
      { id: "tasks", status: "todo", title: "Tasks", detail, href: "/tasks" },
      step("tasks") ?? { title: `Do ${plural(s.todayTasks, "task")} due today`, reason: "Start with the most important one.", href: "/tasks", action: "Open tasks" },
    );
  };

  // Overdue tasks come first; tasks that are only due today wait until after the training.
  if (s.overdueTasks) tasks();

  const { count, complete } = s.dueReviews;
  if (count > 0) {
    const action = step("review");
    add(
      { id: "review", status: "todo", title: "Reviews due", detail: `${complete ? "" : "At least "}${plural(count, "item")}`, href: action?.href ?? "/remember/memory-revision" },
      action,
    );
  } else if (!complete) add(unknown("review", "Reviews due", "/remember/memory-revision"));

  if (s.path === null) add(unknown("path", "My Path session", "/path"));
  else if (s.path !== "none") {
    add(
      { id: "path", status: s.path.done ? "done" : "todo", title: "My Path session", detail: s.path.done ? "Done today." : "Not done yet today.", href: "/path" },
      { title: "Do today's My Path session", reason: "One clear session towards your goal.", href: "/path", action: "Start session" },
    );
  }

  if (s.gym === null) add(unknown("gym", "Mind Gym daily session", "/think/session"));
  else {
    const [first] = s.gym.left;
    add(
      {
        id: "gym",
        status: first ? "todo" : "done",
        title: "Mind Gym daily session",
        detail: first ? `${plural(s.gym.left.length, "exercise")} left` : "Done today.",
        href: "/think/session",
      },
      first && { title: first.title, reason: "About 5 minutes.", href: first.href, action: "Start exercise" },
    );
  }

  if (!s.overdueTasks) tasks();

  if (s.habits === null) add(unknown("habits", "Habits", "/tasks/daily-schedule"));
  else if (s.habits.scheduled > 0) {
    add(
      {
        id: "habits",
        status: habitsLeft > 0 ? "todo" : "done",
        title: "Habits",
        detail: habitsLeft > 0 ? `${habitsLeft} of ${s.habits.scheduled} left today` : "All done today.",
        href: "/tasks/daily-schedule",
      },
      step("habits"),
    );
  }

  if (s.weeklyReviewDue === null) add(unknown("weekly-review", "Weekly review", "/organise/review"));
  else if (s.weeklyReviewDue) {
    add({ id: "weekly-review", status: "todo", title: "Weekly review", detail: "Due now.", href: "/organise/review" }, step("weekly-review"));
  }

  if (s.goals === null) add(unknown("goals", "Open goals", "/tasks/promise-land"));
  else if (s.goals.open > 0) {
    add(
      {
        id: "goals",
        status: s.goals.overdue > 0 ? "todo" : "info",
        title: "Open goals",
        detail: `${s.goals.open} open${s.goals.overdue > 0 ? `, ${s.goals.overdue} past the date` : ""}`,
        href: "/tasks/promise-land",
      },
      step("goals"),
    );
  }

  const first = items.find((item) => actions.has(item.id));
  // With nothing due, offer an optional step, but only when nothing is hidden behind a failed read.
  const spare = items.some((item) => item.status === "unknown") ? undefined : (step("practice") ?? step("milestone") ?? step("set-goal"));
  return { items, next: (first && actions.get(first.id)) ?? spare ?? null };
}
