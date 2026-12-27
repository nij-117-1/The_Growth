import assert from "node:assert/strict";
import { test } from "node:test";
import { buildToday, type TodaySignals } from "./today";

const clear: TodaySignals = {
  overdueTasks: 0,
  todayTasks: 0,
  dueReviews: { count: 0, complete: true },
  habits: { done: 0, scheduled: 0 },
  path: "none",
  gym: { left: [] },
  goals: { open: 1, overdue: 0 },
  weeklyReviewDue: false,
  practiceMinutesLast7Days: null,
  nextMilestoneTitle: null,
};
const drill = { title: "One memory exercise", href: "/remember/memory" };

test("overdue tasks lead", () => {
  const { items, next } = buildToday({ ...clear, overdueTasks: 1, dueReviews: { count: 3, complete: true }, path: { done: false } });
  assert.deepEqual(items.slice(0, 3).map((item) => item.id), ["tasks", "review", "path"]);
  assert.equal(next?.href, "/tasks");
});

test("tasks only due today come after training", () => {
  const { items, next } = buildToday({ ...clear, todayTasks: 2, gym: { left: [drill] } });
  assert.deepEqual(items.map((item) => item.id), ["gym", "tasks", "goals"]);
  assert.equal(next?.href, "/remember/memory");
});

test("done and info rows are never the next step", () => {
  const { next } = buildToday({ ...clear, path: { done: true }, habits: { done: 1, scheduled: 2 } });
  assert.equal(next?.href, "/tasks/daily-schedule");
  assert.equal(buildToday({ ...clear, path: { done: true } }).next, null);
});

test("unknown is shown as unknown, never as zero or done", () => {
  const { items, next } = buildToday({
    ...clear,
    overdueTasks: null,
    todayTasks: null,
    dueReviews: { count: 0, complete: false },
    habits: null,
    path: null,
    gym: null,
    goals: null,
    weeklyReviewDue: null,
  });
  assert.equal(items.length, 7);
  assert.ok(items.every((item) => item.status === "unknown"));
  assert.equal(next, null);
});

test("a partial review count says so", () => {
  const { items } = buildToday({ ...clear, dueReviews: { count: 2, complete: false } });
  assert.equal(items[0].detail, "At least 2 items");
});

test("with nothing due, an optional step is offered", () => {
  assert.equal(buildToday({ ...clear, goals: { open: 0, overdue: 0 } }).next?.href, "/tasks/promise-land");
});
