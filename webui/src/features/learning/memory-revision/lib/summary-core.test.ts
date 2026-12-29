/**
 * Tests for the pure Memory Revision summary (Progress Hub numbers): windows, the retention
 * threshold, unreadable dates and older records without a review log. Fixed clock, fake data.
 * Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/learning/memory-revision/lib/summary-core.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { MemorySet, SetReviewLogEntry } from "../types";
import { computeMemorySummary, MIN_REVIEWS_FOR_RETENTION } from "./summary-core";
import { MS_PER_DAY } from "./scheduler";

const NOW = new Date("2026-12-27T10:00:00.000Z");
const ago = (days: number) => new Date(NOW.getTime() - days * MS_PER_DAY).toISOString();
const ahead = (days: number) => new Date(NOW.getTime() + days * MS_PER_DAY).toISOString();

function set(overrides: Partial<MemorySet> = {}): MemorySet {
  return {
    id: "s1",
    owner: "user-a",
    masterSubjectId: "subject-1",
    title: "Set",
    topic: "Set topic",
    technique: "",
    explanation: "",
    memory_hooks: [],
    retention_plan: [],
    box: 1,
    dueAt: ago(1),
    timesReviewed: 0,
    timesRemembered: 0,
    lastReviewedAt: null,
    createdAt: ago(30),
    updatedAt: ago(30),
    ...overrides,
  } as MemorySet;
}

const entry = (grade: SetReviewLogEntry["grade"], at: string): SetReviewLogEntry => ({ at, grade, early: false });

test("empty state: no sets gives zero counts, no retention and no next time", () => {
  assert.deepEqual(computeMemorySummary([], NOW), {
    totalCards: 0, dueNow: 0, reviewedLast7Days: 0, retentionLast30DaysPercent: null, nextDueAt: null,
  });
});

test("boundary: a review exactly 7 days old is outside the 7-day window, 6 days 23 hours is inside", () => {
  const s = set({
    reviewLog: [
      entry("good", ago(7)),
      entry("good", new Date(NOW.getTime() - 7 * MS_PER_DAY + 1).toISOString()),
    ],
  });
  assert.equal(computeMemorySummary([s], NOW).reviewedLast7Days, 1);
});

test("boundary: a review exactly 30 days old is outside the retention window", () => {
  const logs = [entry("good", ago(30)), ...Array.from({ length: MIN_REVIEWS_FOR_RETENTION }, () => entry("good", ago(1)))];
  assert.equal(computeMemorySummary([set({ reviewLog: logs })], NOW).retentionLast30DaysPercent, 100);
});

test("retention needs at least five reviews in 30 days, and rounds to a whole percent", () => {
  const four = set({ reviewLog: [entry("good", ago(1)), entry("good", ago(1)), entry("good", ago(1)), entry("again", ago(1))] });
  assert.equal(computeMemorySummary([four], NOW).retentionLast30DaysPercent, null);

  const threeOfSeven = set({
    reviewLog: [
      entry("good", ago(1)), entry("hard", ago(1)), entry("easy", ago(1)),
      entry("again", ago(1)), entry("again", ago(1)), entry("again", ago(1)), entry("again", ago(1)),
    ],
  });
  assert.equal(computeMemorySummary([threeOfSeven], NOW).retentionLast30DaysPercent, 43); // 3 / 7 = 42.86
});

test("reviews dated after now are ignored everywhere", () => {
  const s = set({ reviewLog: [entry("good", ahead(1)), entry("again", ahead(2))] });
  const sum = computeMemorySummary([s], NOW);
  assert.equal(sum.reviewedLast7Days, 0);
  assert.equal(sum.retentionLast30DaysPercent, null);
});

test("an unreadable review time is skipped, not counted as recent", () => {
  const s = set({ reviewLog: [entry("good", "garbage"), entry("good", ago(2))] });
  assert.equal(computeMemorySummary([s], NOW).reviewedLast7Days, 1);
});

test("older record with no review log counts its last review for activity but not for retention", () => {
  const legacy = set({ lastReviewedAt: ago(2), timesReviewed: 4, timesRemembered: 1 });
  const sum = computeMemorySummary([legacy], NOW);
  assert.equal(sum.reviewedLast7Days, 1);
  assert.equal(sum.retentionLast30DaysPercent, null);
});

test("a non-empty review log takes precedence over lastReviewedAt for activity", () => {
  const s = set({ lastReviewedAt: ago(1), reviewLog: [entry("good", ago(20))] });
  assert.equal(computeMemorySummary([s], NOW).reviewedLast7Days, 0);
});

test("an empty review log falls back to lastReviewedAt", () => {
  const s = set({ lastReviewedAt: ago(3), reviewLog: [] });
  assert.equal(computeMemorySummary([s], NOW).reviewedLast7Days, 1);
});

test("due counts: a set due exactly now is due, an unreadable date counts as due but never as next", () => {
  const exact = set({ id: "exact", dueAt: NOW.toISOString() });
  const broken = set({ id: "broken", dueAt: "not a date" });
  const later = set({ id: "later", dueAt: ahead(4) });
  const sooner = set({ id: "sooner", dueAt: ahead(2) });
  const sum = computeMemorySummary([exact, broken, later, sooner], NOW);
  assert.equal(sum.dueNow, 2);
  assert.equal(sum.totalCards, 4);
  assert.equal(sum.nextDueAt, ahead(2));
});

test("nextDueAt is null when every set is already due", () => {
  assert.equal(computeMemorySummary([set({ dueAt: ago(1) })], NOW).nextDueAt, null);
});

test("accepts epoch milliseconds as the clock, same result as a Date", () => {
  const s = set({ reviewLog: [entry("good", ago(1)), entry("again", ago(1))], dueAt: ahead(1) });
  assert.deepEqual(computeMemorySummary([s], NOW.getTime()), computeMemorySummary([s], NOW));
});
