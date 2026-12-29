/**
 * Tests for applying one graded review to a saved set: new vs reviewed, the state of older
 * records, early reviews and the kept fields. Fixed clock, fake data. Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/learning/memory-revision/lib/review-set.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { MemorySet } from "../types";
import { applyGrade, isNewSet, schedulerStateOf } from "./review-set";
import { DEFAULT_EASE, MS_PER_DAY } from "./scheduler";

const NOW = new Date("2026-12-27T10:00:00.000Z");
const ago = (days: number) => new Date(NOW.getTime() - days * MS_PER_DAY).toISOString();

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
    box: 0,
    dueAt: ago(1),
    timesReviewed: 0,
    timesRemembered: 0,
    lastReviewedAt: null,
    createdAt: ago(30),
    updatedAt: ago(30),
    ...overrides,
  } as MemorySet;
}

test("isNewSet: true only when the set has never been reviewed", () => {
  assert.equal(isNewSet({ timesReviewed: 0 }), true);
  assert.equal(isNewSet({ timesReviewed: 1 }), false);
  assert.equal(isNewSet({ timesReviewed: undefined as unknown as number }), true);
});

test("schedulerStateOf: a new set starts at repetitions 0 with the default ease", () => {
  const state = schedulerStateOf(set());
  assert.equal(state.repetitions, 0);
  assert.equal(state.ease, DEFAULT_EASE);
  assert.equal(state.lapses, 0);
});

test("schedulerStateOf: stored scheduler fields are used as they are", () => {
  const state = schedulerStateOf(
    set({ sched: { intervalDays: 6, ease: 2.2, repetitions: 2, lapses: 1 }, timesReviewed: 2 }),
  );
  assert.equal(state.intervalDays, 6);
  assert.equal(state.ease, 2.2);
  assert.equal(state.repetitions, 2);
  assert.equal(state.lapses, 1);
});

test("schedulerStateOf: an out-of-range old box is clamped and a bad box is treated as 0", () => {
  const high = schedulerStateOf(set({ box: 99, timesReviewed: 3, timesRemembered: 3 }));
  assert.equal(high.repetitions, 5);
  const negative = schedulerStateOf(set({ box: -4, timesReviewed: 3, timesRemembered: 3 }));
  assert.equal(negative.repetitions, 0);
  const infinite = schedulerStateOf(set({ box: Infinity, timesReviewed: 1, timesRemembered: 1 }));
  assert.equal(infinite.repetitions, 0);
});

test("schedulerStateOf: lapses are never negative when remembered exceeds reviewed", () => {
  assert.equal(schedulerStateOf(set({ box: 2, timesReviewed: 2, timesRemembered: 5 })).lapses, 0);
});

test("applyGrade: first review of a new set sets the log, counters and schedule", () => {
  const next = applyGrade(set({ id: "new" }), "good", NOW);
  assert.equal(next.timesReviewed, 1);
  assert.equal(next.timesRemembered, 1);
  assert.equal(next.lastReviewedAt, NOW.toISOString());
  assert.equal(next.updatedAt, NOW.toISOString());
  assert.equal(next.lastReviewEarly, false);
  assert.deepEqual(next.reviewLog?.map((e) => e.grade), ["good"]);
  assert.equal(isNewSet(next), false);
});

test("applyGrade: again does not count as remembered but still counts as a review", () => {
  const next = applyGrade(set({ timesReviewed: 2, timesRemembered: 2 }), "again", NOW);
  assert.equal(next.timesReviewed, 3);
  assert.equal(next.timesRemembered, 2);
  assert.equal(next.reviewLog?.at(-1)?.grade, "again");
});

test("applyGrade: an early hard review leaves the due time and box alone, and is flagged early", () => {
  const future = new Date(NOW.getTime() + 2 * MS_PER_DAY).toISOString();
  const next = applyGrade(set({ box: 2, dueAt: future, timesReviewed: 3, timesRemembered: 3 }), "hard", NOW);
  assert.equal(next.dueAt, future);
  assert.equal(next.box, 2);
  assert.equal(next.lastReviewEarly, true);
  assert.equal(next.reviewLog?.at(-1)?.early, true);
  assert.equal(next.timesReviewed, 4);
});

test("applyGrade: a grade on an overdue set moves dueAt to after now", () => {
  const next = applyGrade(set({ dueAt: ago(3), timesReviewed: 1, timesRemembered: 1 }), "easy", NOW);
  assert.ok(Date.parse(next.dueAt) > NOW.getTime());
  assert.equal(next.lastReviewEarly, false);
});

test("applyGrade keeps owner, subject, content and history fields", () => {
  const original = set({
    title: "Kept title",
    topic: "Kept topic",
    memory_hooks: [{ concept: "c", hook: "h" }],
    completed_steps: [0, 2],
    createdAt: ago(40),
  });
  const next = applyGrade(original, "good", NOW);
  assert.equal(next.owner, "user-a");
  assert.equal(next.masterSubjectId, "subject-1");
  assert.equal(next.title, "Kept title");
  assert.equal(next.topic, "Kept topic");
  assert.deepEqual(next.memory_hooks, [{ concept: "c", hook: "h" }]);
  assert.deepEqual(next.completed_steps, [0, 2]);
  assert.equal(next.createdAt, ago(40));
  assert.equal(next.id, "s1");
});

test("applyGrade: the review log never grows past 200 entries and keeps the newest", () => {
  let s = set();
  for (let i = 0; i < 205; i++) {
    s = applyGrade({ ...s, dueAt: ago(1) }, "good", new Date(NOW.getTime() + i * 1000));
  }
  assert.equal(s.reviewLog?.length, 200);
  assert.equal(s.reviewLog?.at(-1)?.at, new Date(NOW.getTime() + 204 * 1000).toISOString());
});
