// src/features/growth/lib/growth.test.ts
/**
 * Tests for My Growth's pure rules. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/growth/lib/growth.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { suggestSteps, type StepSignals } from "./next-step";
import { isReviewDue, normalizeReviews, previousWeekStart, weekStart, type WeeklyReview } from "./reviews";

const quiet: StepSignals = {
  overdueTasks: 0,
  dueReviews: 0,
  habitsLeft: 0,
  overdueGoals: 0,
  openGoals: 1,
  practiceMinutesLast7Days: null,
  nextMilestoneTitle: null,
  weeklyReviewDue: false,
};

const review = (week: string): WeeklyReview => ({ week, wentWell: "a", blocked: "", changeNext: "", updatedAt: "" });

test("nothing to do gives no steps", () => {
  assert.deepEqual(suggestSteps(quiet), []);
});

test("steps come in priority order", () => {
  const ids = suggestSteps({ ...quiet, overdueTasks: 2, dueReviews: 1, habitsLeft: 3, openGoals: 0 }).map((step) => step.id);
  assert.deepEqual(ids, ["tasks", "review", "habits", "set-goal"]);
});

test("someone who never logged practice is not told to get back to it", () => {
  assert.equal(suggestSteps(quiet).some((step) => step.id === "practice"), false);
  assert.equal(suggestSteps({ ...quiet, practiceMinutesLast7Days: 0 })[0]?.id, "practice");
});

test("weeks start on Monday, including across a month", () => {
  assert.equal(weekStart(new Date(2026, 11, 27)), "2026-12-21"); // Sunday
  assert.equal(weekStart(new Date(2026, 11, 21)), "2026-12-21"); // Monday
  assert.equal(previousWeekStart(new Date(2027, 0, 1)), "2026-12-21");
});

test("review is due Friday to Monday only", () => {
  assert.equal(isReviewDue([], new Date(2026, 11, 24)), false); // Thursday
  assert.equal(isReviewDue([], new Date(2026, 11, 25)), true);
  assert.equal(isReviewDue([review("2026-12-21")], new Date(2026, 11, 25)), false);
  assert.equal(isReviewDue([], new Date(2026, 11, 28)), true); // Monday
  assert.equal(isReviewDue([review("2026-12-21")], new Date(2026, 11, 28)), false);
});

test("bad stored data is dropped and weeks are unique", () => {
  const out = normalizeReviews([null, { week: "x" }, review("2026-12-14"), review("2026-12-21"), review("2026-12-14")]);
  assert.deepEqual(out.map((item) => item.week), ["2026-12-21", "2026-12-14"]);
  assert.deepEqual(normalizeReviews({}), []);
});
