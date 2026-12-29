/**
 * Tests for the pure "Due now" queue: ordering, the daily limit for new sets, unreadable dates
 * and the next due time. Fixed clock, fake data. Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/learning/memory-revision/lib/queue.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { MemorySet } from "../types";
import { applyGrade } from "./review-set";
import { buildDueQueue, DEFAULT_NEW_PER_DAY } from "./queue";
import { MS_PER_DAY } from "./scheduler";

const NOW = new Date("2026-12-27T10:00:00.000Z");
const at = (offsetMs: number) => new Date(NOW.getTime() + offsetMs).toISOString();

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
    dueAt: at(-MS_PER_DAY),
    timesReviewed: 0,
    timesRemembered: 0,
    lastReviewedAt: null,
    createdAt: at(-2 * MS_PER_DAY),
    updatedAt: at(-2 * MS_PER_DAY),
    ...overrides,
  } as MemorySet;
}

test("empty state: no sets gives an empty queue with no next time", () => {
  assert.deepEqual(buildDueQueue([], NOW), {
    items: [], count: 0, newCount: 0, deferredNew: 0, nextDueAt: null,
  });
});

test("default daily new limit is 10", () => {
  assert.equal(DEFAULT_NEW_PER_DAY, 10);
  const fresh = Array.from({ length: 12 }, (_, i) => set({ id: `n${i}`, dueAt: at(-(12 - i) * 1000) }));
  const q = buildDueQueue(fresh, NOW);
  assert.equal(q.newCount, 10);
  assert.equal(q.deferredNew, 2);
});

test("a due set exactly at now is due; a set one millisecond later is not", () => {
  const exact = set({ id: "exact", dueAt: NOW.toISOString(), timesReviewed: 1 });
  const later = set({ id: "later", dueAt: at(1), timesReviewed: 1 });
  const q = buildDueQueue([later, exact], NOW);
  assert.deepEqual(q.items.map((s) => s.id), ["exact"]);
  assert.equal(q.nextDueAt, at(1));
});

test("reviewed sets come before new sets even when the new set is more overdue", () => {
  const q = buildDueQueue(
    [set({ id: "new-old", dueAt: at(-30 * MS_PER_DAY) }), set({ id: "rev", dueAt: at(-MS_PER_DAY), timesReviewed: 3 })],
    NOW,
  );
  assert.deepEqual(q.items.map((s) => s.id), ["rev", "new-old"]);
});

test("boundary: a new set started exactly 24 hours ago no longer uses the daily allowance", () => {
  const started = applyGrade(set({ id: "started" }), "good", new Date(NOW.getTime() - MS_PER_DAY));
  const q = buildDueQueue([started, set({ id: "n1" }), set({ id: "n2" })], NOW, 2);
  assert.deepEqual(q.items.filter((s) => s.id.startsWith("n")).map((s) => s.id), ["n1", "n2"]);
  assert.equal(q.deferredNew, 0);
});

test("boundary: a new set started 23 hours ago still uses the daily allowance", () => {
  const started = applyGrade(set({ id: "started" }), "good", new Date(NOW.getTime() - 23 * 3_600_000));
  const q = buildDueQueue([started, set({ id: "n1" }), set({ id: "n2" })], NOW, 2);
  assert.deepEqual(q.items.map((s) => s.id), ["n1"]);
  assert.equal(q.deferredNew, 1);
});

test("a limit of zero holds back every new set, but reviewed sets still show", () => {
  const q = buildDueQueue([set({ id: "n1" }), set({ id: "rev", timesReviewed: 2 })], NOW, 0);
  assert.deepEqual(q.items.map((s) => s.id), ["rev"]);
  assert.equal(q.newCount, 0);
  assert.equal(q.deferredNew, 1);
});

test("an unreadable dueAt counts as due, comes first, and never blocks next due", () => {
  const broken = set({ id: "broken", dueAt: "not a date", timesReviewed: 1 });
  const later = set({ id: "later", dueAt: at(MS_PER_DAY), timesReviewed: 1 });
  const q = buildDueQueue([later, broken], NOW);
  assert.deepEqual(q.items.map((s) => s.id), ["broken"]);
  assert.equal(q.nextDueAt, at(MS_PER_DAY));
});

test("a negative limit allows no new sets and a fractional limit is rounded down", () => {
  assert.equal(buildDueQueue([set({ id: "n1" })], NOW, -5).newCount, 0);
  assert.equal(buildDueQueue([set({ id: "n1" }), set({ id: "n2" })], NOW, 1.9).newCount, 1);
});
