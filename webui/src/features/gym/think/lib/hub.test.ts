/** Checks the Think hub rules: practice days, the next skill to try and level changes. */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { PracticeEntry } from "../../practice/lib/log";
import { levelChange, setDays, suggestSkill } from "./hub";
import { normalizeProgress, record } from "./progress";

const entry = (day: number, activity = "set:daily", kind: PracticeEntry["kind"] = "think"): PracticeEntry => ({
  at: new Date(2026, 2, day, 12).toISOString(),
  kind,
  activity,
  correct: 0,
  total: 0,
  ms: null,
});

test("practice days: only finished think sets count, ending today", () => {
  const days = setDays([entry(10), entry(10), entry(8, "set:spatial"), entry(9, "maths"), entry(7, "set:x", "memory")], new Date(2026, 2, 10, 23), 4);
  assert.deepEqual(days, [false, true, false, true]);
});

test("practice days: an empty log gives all blank days", () => {
  assert.deepEqual(setDays([], new Date(2026, 2, 10), 3), [false, false, false]);
});

test("suggestion: nothing before the first answer, then an untried skill", () => {
  const fresh = normalizeProgress({});
  assert.equal(suggestSkill(fresh), null);
  assert.equal(suggestSkill(record(fresh, "logic", true)), "spatial");
  assert.equal(suggestSkill(record(fresh, "logic", true), ["spatial"]), "number");
});

test("suggestion: when all are tried, the lowest level and then the fewest right", () => {
  const progress = normalizeProgress({
    logic: { level: 3, answered: 4, recent: [true] },
    spatial: { level: 2, answered: 4, recent: [true, true] },
    number: { level: 2, answered: 4, recent: [true, false] },
    focus: { level: 4, answered: 4, recent: [false] },
  });
  assert.equal(suggestSkill(progress), "number");
  assert.equal(suggestSkill(progress, ["number"]), "spatial");
});

test("level change wording", () => {
  assert.equal(levelChange(1, 3), "up from level 1 to 3");
  assert.equal(levelChange(3, 2), "eased from level 3 to 2");
  assert.equal(levelChange(2, 2), "stayed at level 2");
});
