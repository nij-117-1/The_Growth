// Checks the pure rules the weekly review page relies on. Reviews are per user and are not
// tied to a skill, so they are shared across skills on purpose.
import test from "node:test";
import assert from "node:assert/strict";
import { isReviewDue, normalizeReviews, previousWeekStart, weekStart, type WeeklyReview } from "@/features/growth/lib/reviews";

const review = (week: string, wentWell = "ok"): WeeklyReview => ({
  week,
  wentWell,
  blocked: "",
  changeNext: "",
  updatedAt: "2026-12-01T00:00:00.000Z",
});

// 2026-12-27 is a Sunday, so Monday of that week is 2026-12-21.
const WEDNESDAY = new Date(2026, 11, 30, 12);
const FRIDAY = new Date(2026, 11, 25, 12);
const MONDAY = new Date(2026, 11, 28, 12);

test("happy path: weeks start on Monday and last week is the week before", () => {
  assert.equal(weekStart(WEDNESDAY), "2026-12-28");
  assert.equal(previousWeekStart(WEDNESDAY), "2026-12-21");
  assert.equal(weekStart(new Date(2026, 11, 27, 12)), "2026-12-21");
});

test("happy path: a Friday is due until this week (starting 2026-12-21) has a review", () => {
  assert.equal(isReviewDue([], FRIDAY), true);
  assert.equal(isReviewDue([review("2026-12-14")], FRIDAY), true);
  assert.equal(isReviewDue([review("2026-12-21")], FRIDAY), false);
});

test("Monday asks for last week unless it is already saved", () => {
  assert.equal(isReviewDue([], MONDAY), true);
  assert.equal(isReviewDue([review("2026-12-21")], MONDAY), false);
});

test("empty state: no reviews yet and mid-week gives no reminder and an empty list", () => {
  assert.deepEqual(normalizeReviews(undefined), []);
  assert.deepEqual(normalizeReviews([]), []);
  assert.equal(isReviewDue([], WEDNESDAY), false);
});

test("error path: damaged entries are dropped, and a non-text answer becomes empty text", () => {
  assert.deepEqual(normalizeReviews("damaged"), []);
  const cleaned = normalizeReviews([
    { week: "not-a-week", wentWell: "x" },
    null,
    { week: "2026-12-28", wentWell: 5 },
  ]);
  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0]?.week, "2026-12-28");
  assert.equal(cleaned[0]?.wentWell, "");
});

test("one review per week: the later save for the same week replaces the earlier one", () => {
  const reviews = normalizeReviews([review("2026-12-21", "first"), review("2026-12-21", "second")]);
  assert.equal(reviews.length, 1);
  assert.equal(reviews[0]?.wentWell, "second");
});
