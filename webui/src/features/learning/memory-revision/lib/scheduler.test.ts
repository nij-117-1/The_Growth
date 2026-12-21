// src/features/learning/memory-revision/lib/scheduler.test.ts
/**
 * Tests for the scheduler, set review, due queue and summary. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/learning/memory-revision/lib/scheduler.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_EASE,
  MAX_INTERVAL_DAYS,
  MIN_EASE,
  MIN_INTERVAL_DAYS,
  MS_PER_DAY,
  formatInterval,
  normalizeSchedulerState,
  previewIntervals,
  schedule,
  type Grade,
  type SchedulerState,
} from "./scheduler";
import { applyGrade, schedulerStateOf } from "./review-set";
import { buildDueQueue } from "./queue";
import { computeMemorySummary } from "./summary-core";
import type { MemorySet } from "../types";

const NOW = new Date("2026-03-01T12:00:00.000Z");
const dueNow = NOW.toISOString();

function state(over: Partial<SchedulerState> = {}): SchedulerState {
  return { intervalDays: 1, ease: DEFAULT_EASE, repetitions: 0, lapses: 0, dueAt: dueNow, ...over };
}
function days(result: { state: SchedulerState }): number {
  return (Date.parse(result.state.dueAt) - NOW.getTime()) / MS_PER_DAY;
}
function set(over: Partial<MemorySet> = {}): MemorySet {
  return {
    id: "a", owner: "u", masterSubjectId: "m", title: "t", topic: "topic", technique: "", explanation: "",
    memory_hooks: [], retention_plan: [] as unknown as MemorySet["retention_plan"],
    box: 1, dueAt: dueNow, timesReviewed: 0, timesRemembered: 0, lastReviewedAt: null,
    createdAt: dueNow, updatedAt: dueNow, ...over,
  };
}

test("first review steps: again 10 min, hard 12 h, good 1 day, easy 4 days", () => {
  assert.ok(Math.abs(days(schedule(state(), "again", NOW)) - 10 / 1440) < 1e-9);
  assert.equal(days(schedule(state(), "hard", NOW)), 0.5);
  assert.equal(days(schedule(state(), "good", NOW)), 1);
  assert.equal(days(schedule(state(), "easy", NOW)), 4);
});

test("second step gives 3 days on good, then intervals grow by ease", () => {
  const s1 = schedule(state(), "good", NOW).state;
  assert.equal(s1.repetitions, 1);
  const s2 = schedule({ ...s1, dueAt: dueNow }, "good", NOW);
  assert.equal(days(s2), 3);
  const s3 = schedule({ ...s2.state, dueAt: dueNow }, "good", NOW);
  assert.equal(days(s3), 8); // 3 * 2.5 = 7.5 rounds to 8
});

test("hard < good < easy and all grow the interval after the second step", () => {
  const base = state({ repetitions: 4, intervalDays: 10 });
  const [h, g, e] = (["hard", "good", "easy"] as Grade[]).map((x) => days(schedule(base, x, NOW)));
  assert.ok(h > 10 && g > h && e > g, `${h} ${g} ${e}`);
});

test("a tiny interval still grows by at least a day", () => {
  const base = state({ repetitions: 3, intervalDays: 1, ease: MIN_EASE });
  assert.ok(days(schedule(base, "hard", NOW)) >= 2);
});

test("lapse: again resets repetitions, counts the lapse, lowers ease, floors at ease minimum", () => {
  let s = state({ repetitions: 6, intervalDays: 40, lapses: 1 });
  s = schedule(s, "again", NOW).state;
  assert.equal(s.repetitions, 0);
  assert.equal(s.lapses, 2);
  assert.equal(s.ease, 2.3);
  for (let i = 0; i < 20; i++) s = schedule({ ...s, dueAt: dueNow }, "again", NOW).state;
  assert.equal(s.ease, MIN_EASE);
  assert.equal(s.lapses, 22);
  assert.equal(s.intervalDays, MIN_INTERVAL_DAYS);
});

test("long streak of easy reviews stays within the interval cap and ease ceiling", () => {
  let s = state();
  for (let i = 0; i < 40; i++) {
    const r = schedule({ ...s, dueAt: dueNow }, "easy", NOW);
    s = r.state;
    assert.ok(s.intervalDays <= MAX_INTERVAL_DAYS);
    assert.ok(s.ease <= 3);
  }
  assert.equal(s.intervalDays, MAX_INTERVAL_DAYS);
  assert.equal(s.repetitions, 40);
});

test("early hard/good/easy leave the schedule alone, early again still lapses", () => {
  const future = new Date(NOW.getTime() + 2 * MS_PER_DAY).toISOString();
  const s = state({ repetitions: 3, intervalDays: 7, dueAt: future });
  for (const g of ["hard", "good", "easy"] as Grade[]) {
    const r = schedule(s, g, NOW);
    assert.equal(r.early, true);
    assert.equal(r.unchanged, true);
    assert.deepEqual(r.state, s);
  }
  const again = schedule(s, "again", NOW);
  assert.equal(again.unchanged, false);
  assert.equal(again.state.lapses, 1);
});

test("deterministic and does not mutate its input", () => {
  const s = state({ repetitions: 2, intervalDays: 3 });
  const copy = { ...s };
  assert.deepEqual(schedule(s, "good", NOW), schedule(s, "good", NOW));
  assert.deepEqual(s, copy);
});

test("invalid grades and invalid time throw RangeError", () => {
  for (const bad of ["", "GOOD", "great", null, undefined, 3]) {
    assert.throws(() => schedule(state(), bad as unknown as Grade, NOW), RangeError);
  }
  assert.throws(() => schedule(state(), "good", new Date("nope")), RangeError);
});

test("normalizeSchedulerState repairs junk values", () => {
  const n = normalizeSchedulerState({ intervalDays: -5, ease: 99, repetitions: -2.7, lapses: "x", dueAt: "bad" }, dueNow);
  assert.equal(n.intervalDays, MIN_INTERVAL_DAYS);
  assert.equal(n.ease, 3);
  assert.equal(n.repetitions, 0);
  assert.equal(n.lapses, 0);
  assert.equal(n.dueAt, dueNow);
  assert.equal(normalizeSchedulerState(null, dueNow).ease, DEFAULT_EASE);
  assert.equal(normalizeSchedulerState({ intervalDays: Infinity }, dueNow).intervalDays, 1);
});

test("previewIntervals and formatInterval", () => {
  const p = previewIntervals(state(), NOW);
  assert.equal(formatInterval(p.again.state.intervalDays), "10 min");
  assert.equal(formatInterval(p.hard.state.intervalDays), "12 h");
  assert.equal(formatInterval(p.good.state.intervalDays), "1 day");
  assert.equal(formatInterval(p.easy.state.intervalDays), "4 days");
  assert.equal(formatInterval(180), "6 mo");
  assert.equal(formatInterval(0), "now");
});

test("legacy set without scheduler fields: new set is repetitions 0, reviewed set maps from its box", () => {
  assert.equal(schedulerStateOf(set()).repetitions, 0);
  const old = schedulerStateOf(set({ box: 3, timesReviewed: 5, timesRemembered: 4 }));
  assert.equal(old.repetitions, 3);
  assert.equal(old.intervalDays, 7);
  assert.equal(old.lapses, 1);
  assert.equal(schedulerStateOf(set({ box: NaN as number, timesReviewed: 2 })).repetitions, 0);
});

test("applyGrade keeps existing fields, fills new ones, and caps the log", () => {
  const legacy = { ...set({ box: 2, timesReviewed: 3, timesRemembered: 3, completed_steps: [1] }), extra: "keep" } as MemorySet;
  const next = applyGrade(legacy, "good", NOW) as MemorySet & { extra?: string };
  assert.equal(next.extra, "keep");
  assert.deepEqual(next.completed_steps, [1]);
  assert.equal(next.title, "t");
  assert.equal(next.timesReviewed, 4);
  assert.equal(next.timesRemembered, 4);
  assert.equal(next.box, 3);
  assert.equal(next.sched?.repetitions, 3);
  assert.equal(next.reviewLog?.length, 1);
  assert.equal(next.lastReviewedAt, NOW.toISOString());
  let s = set();
  for (let i = 0; i < 250; i++) s = applyGrade({ ...s, dueAt: dueNow }, "good", NOW);
  assert.equal(s.reviewLog?.length, 200);
  const failed = applyGrade(set({ timesReviewed: 2, timesRemembered: 2 }), "again", NOW);
  assert.equal(failed.box, 0);
  assert.equal(failed.timesRemembered, 2);
});

test("early good on a set keeps box and dueAt, but counts the review", () => {
  const future = new Date(NOW.getTime() + 3 * MS_PER_DAY).toISOString();
  const next = applyGrade(set({ box: 3, dueAt: future, timesReviewed: 4, timesRemembered: 4 }), "good", NOW);
  assert.equal(next.dueAt, future);
  assert.equal(next.box, 3);
  assert.equal(next.timesReviewed, 5);
  assert.equal(next.lastReviewEarly, true);
});

test("due queue: most overdue first, reviewed before new, daily new limit, next due", () => {
  const day = (n: number) => new Date(NOW.getTime() + n * MS_PER_DAY).toISOString();
  const sets = [
    set({ id: "new1", dueAt: day(-5) }),
    set({ id: "new2", dueAt: day(-4) }),
    set({ id: "new3", dueAt: day(-3) }),
    set({ id: "r-recent", dueAt: day(-1), timesReviewed: 2 }),
    set({ id: "r-old", dueAt: day(-9), timesReviewed: 2 }),
    set({ id: "later", dueAt: day(2), timesReviewed: 2 }),
    set({ id: "later2", dueAt: day(1), timesReviewed: 1 }),
  ];
  const q = buildDueQueue(sets, NOW, 2);
  assert.deepEqual(q.items.map((s) => s.id), ["r-old", "r-recent", "new1", "new2"]);
  assert.equal(q.count, 4);
  assert.equal(q.newCount, 2);
  assert.equal(q.deferredNew, 1);
  assert.equal(q.nextDueAt, day(1));
  const empty = buildDueQueue([set({ dueAt: day(2), timesReviewed: 1 })], NOW);
  assert.equal(empty.count, 0);
  assert.equal(empty.nextDueAt, day(2));
  assert.equal(buildDueQueue([], NOW).nextDueAt, null);
});

test("due queue: new sets already started today use up the daily limit", () => {
  const started = applyGrade(set({ id: "s" }), "good", new Date(NOW.getTime() - 3600_000));
  const q = buildDueQueue([started, set({ id: "n1" }), set({ id: "n2" })], NOW, 2);
  assert.deepEqual(q.items.filter((s) => s.id.startsWith("n")).map((s) => s.id), ["n1"]);
});

test("summary: counts, recent reviews, retention null when thin, nextDueAt", () => {
  const day = (n: number) => new Date(NOW.getTime() + n * MS_PER_DAY).toISOString();
  assert.deepEqual(computeMemorySummary([], NOW), {
    totalCards: 0, dueNow: 0, reviewedLast7Days: 0, retentionLast30DaysPercent: null, nextDueAt: null,
  });
  const log = (g: Grade, ago: number) => ({ at: day(-ago), grade: g, early: false });
  const a = set({ id: "a", dueAt: day(-1), reviewLog: [log("good", 1), log("again", 2), log("good", 10), log("easy", 40)] });
  const b = set({ id: "b", dueAt: day(3), reviewLog: [log("hard", 3), log("good", 20)] });
  const legacy = set({ id: "c", dueAt: day(9), lastReviewedAt: day(-2), timesReviewed: 1 });
  const sum = computeMemorySummary([a, b, legacy], NOW);
  assert.equal(sum.totalCards, 3);
  assert.equal(sum.dueNow, 1);
  assert.equal(sum.reviewedLast7Days, 4); // good, again, hard, legacy
  assert.equal(sum.retentionLast30DaysPercent, 80); // 5 reviews in 30 days, 4 not Again
  assert.equal(sum.nextDueAt, day(3));
  assert.equal(computeMemorySummary([b], NOW).retentionLast30DaysPercent, null); // only 2 reviews
});
