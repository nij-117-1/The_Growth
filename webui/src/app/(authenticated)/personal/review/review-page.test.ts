// Checks the pure rules the weekly review page relies on. Reviews are per user and are not
// tied to a skill, so they are shared across skills on purpose.
import test from "node:test";
import assert from "node:assert/strict";
import {
  formatWeekDate,
  isReviewDue,
  normalizeReviews,
  previousReview,
  previousWeekStart,
  reviewedWeeksCount,
  shiftWeek,
  weekStart,
  type WeeklyReview,
} from "@/features/growth/lib/reviews";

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

test("last week's change: the week before is found, and an older entry without the check reads as unanswered", () => {
  const reviews = normalizeReviews([
    { ...review("2026-12-21"), changeNext: "Study 20 minutes" },
    { ...review("2026-12-28"), lastChangeDone: "partly" },
  ]);
  assert.equal(previousReview(reviews, "2026-12-28")?.changeNext, "Study 20 minutes");
  assert.equal(previousReview(reviews, "2026-12-21"), null);
  assert.equal(reviews.find((item) => item.week === "2026-12-21")?.lastChangeDone, "");
  assert.equal(reviews.find((item) => item.week === "2026-12-28")?.lastChangeDone, "partly");
});

test("error path: a made-up change check is dropped and the rest of the review is kept", () => {
  const [kept] = normalizeReviews([{ ...review("2026-12-21", "keep me"), lastChangeDone: "maybe" }]);
  assert.equal(kept?.wentWell, "keep me");
  assert.equal(kept?.lastChangeDone, "");
});

test("week labels and week steps are plain dates, across a month and year boundary", () => {
  assert.equal(shiftWeek("2026-12-28", -1), "2026-12-21");
  assert.equal(shiftWeek("2027-01-04", -1), "2026-12-28");
  assert.equal(shiftWeek("2026-12-28", 2), "2027-01-11");
  assert.equal(formatWeekDate("2026-12-21"), "21 Dec");
  assert.equal(formatWeekDate("2026-01-05", true), "5 Jan 2026");
});

test("progress: reviewed weeks count only the last eight weeks, this week included", () => {
  const reviews = normalizeReviews([review("2026-12-28"), review("2026-12-21"), review("2026-10-05")]);
  assert.equal(reviewedWeeksCount(reviews, WEDNESDAY), 2);
  assert.equal(reviewedWeeksCount([], WEDNESDAY), 0);
  assert.equal(reviewedWeeksCount(normalizeReviews([review("2026-10-05")]), WEDNESDAY, 13), 1);
});
