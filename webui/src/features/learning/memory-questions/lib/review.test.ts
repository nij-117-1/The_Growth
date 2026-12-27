/**
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/learning/memory-questions/lib/review.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BOX_INTERVAL_DAYS,
  MAX_BOX,
  applyAnswer,
  applyReview,
  earliestDueAt,
  isDue,
  pickQuestion,
  type ReviewFields,
} from "./review";

const NOW = new Date("2026-06-10T12:00:00.000Z");
const DAY_MS = 86_400_000;
const PAST = "2026-06-01T00:00:00.000Z";
const FUTURE = "2026-06-20T00:00:00.000Z";

function fresh(overrides: Partial<ReviewFields> = {}): ReviewFields {
  return { box: 0, dueAt: PAST, timesAsked: 0, timesCorrect: 0, lastAskedAt: null, ...overrides };
}

test("a correct on-time answer moves the question up one box and sets the next review later", () => {
  const next = applyAnswer(fresh(), true, NOW);
  assert.equal(next.box, 1);
  assert.equal(next.dueAt, new Date(NOW.getTime() + BOX_INTERVAL_DAYS[1] * DAY_MS).toISOString());
  assert.equal(next.timesAsked, 1);
  assert.equal(next.timesCorrect, 1);
  assert.equal(next.lastAskedAt, NOW.toISOString());
});

test("a miss sends the question back to box 0 and it is due again straight away", () => {
  const next = applyAnswer(fresh({ box: 4, timesAsked: 5, timesCorrect: 4 }), false, NOW);
  assert.equal(next.box, 0);
  assert.equal(next.dueAt, NOW.toISOString());
  assert.equal(next.timesAsked, 6);
  assert.equal(next.timesCorrect, 4);
});

test("the box never goes past the top box", () => {
  const next = applyAnswer(fresh({ box: MAX_BOX }), true, NOW);
  assert.equal(next.box, MAX_BOX);
});

test("an early correct answer counts as recalled but keeps the box and the review date", () => {
  const state = fresh({ box: 2, dueAt: FUTURE, timesAsked: 3, timesCorrect: 2 });
  const next = applyReview(state, true, NOW, true);
  assert.equal(next.box, 2);
  assert.equal(next.dueAt, FUTURE);
  assert.equal(next.timesAsked, 4);
  assert.equal(next.timesCorrect, 3);
});

test("an early miss is a real miss and resets the schedule", () => {
  const next = applyReview(fresh({ box: 3, dueAt: FUTURE }), false, NOW, true);
  assert.equal(next.box, 0);
  assert.equal(next.dueAt, NOW.toISOString());
});

test("an on-time answer through applyReview matches applyAnswer", () => {
  const state = fresh({ box: 1 });
  assert.deepEqual(applyReview(state, true, NOW, false), applyAnswer(state, true, NOW));
});

test("isDue is true at or after the due time and false before it", () => {
  assert.equal(isDue({ dueAt: PAST }, NOW), true);
  assert.equal(isDue({ dueAt: NOW.toISOString() }, NOW), true);
  assert.equal(isDue({ dueAt: FUTURE }, NOW), false);
});

test("earliestDueAt returns the nearest future review and ignores items already due", () => {
  const items = [{ dueAt: PAST }, { dueAt: "2026-06-30T00:00:00.000Z" }, { dueAt: FUTURE }];
  assert.equal(earliestDueAt(items, NOW), FUTURE);
});

test("earliestDueAt returns null when nothing is scheduled ahead (empty and all-due cases)", () => {
  assert.equal(earliestDueAt([], NOW), null);
  assert.equal(earliestDueAt([{ dueAt: PAST }], NOW), null);
});

const ITEMS = [
  { id: "due-a", dueAt: PAST },
  { id: "due-b", dueAt: PAST },
  { id: "later", dueAt: FUTURE },
];
const NO_OPTIONS = { excludeId: null, skipIds: [] as string[] };

test("due mode only picks questions that are due", () => {
  for (const r of [0, 0.5, 0.99]) {
    const picked = pickQuestion(ITEMS, "due", NOW, NO_OPTIONS, () => r);
    assert.ok(picked && picked.id !== "later");
  }
});

test("early mode only picks questions that are not due yet", () => {
  const picked = pickQuestion(ITEMS, "early", NOW, NO_OPTIONS, () => 0);
  assert.equal(picked?.id, "later");
});

test("the random choice is injectable and picks the matching index", () => {
  assert.equal(pickQuestion(ITEMS, "due", NOW, NO_OPTIONS, () => 0)?.id, "due-a");
  assert.equal(pickQuestion(ITEMS, "due", NOW, NO_OPTIONS, () => 0.99)?.id, "due-b");
});

test("the question just asked is avoided when another choice exists", () => {
  const picked = pickQuestion(ITEMS, "due", NOW, { excludeId: "due-a", skipIds: [] }, () => 0);
  assert.equal(picked?.id, "due-b");
});

test("the question just asked is still returned when it is the only choice", () => {
  const picked = pickQuestion([{ id: "only", dueAt: PAST }], "due", NOW, { excludeId: "only", skipIds: [] }, () => 0);
  assert.equal(picked?.id, "only");
});

test("skipped questions never come back in the run", () => {
  const picked = pickQuestion(ITEMS, "due", NOW, { excludeId: null, skipIds: ["due-a", "due-b"] }, () => 0);
  assert.equal(picked, null);
});

test("empty bank and nothing-due-in-this-mode both return null", () => {
  assert.equal(pickQuestion([], "due", NOW, NO_OPTIONS, () => 0), null);
  assert.equal(pickQuestion([{ id: "later", dueAt: FUTURE }], "due", NOW, NO_OPTIONS, () => 0), null);
});
