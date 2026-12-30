import { test } from "node:test";
import assert from "node:assert/strict";
import { COUNTDOWN_QUICK_STARTS, COUNTER_QUICK_STARTS, unusedQuickStarts } from "./quick-starts";

test("with no items yet, every quick start is offered", () => {
  assert.equal(unusedQuickStarts(COUNTER_QUICK_STARTS, []).length, COUNTER_QUICK_STARTS.length);
  assert.equal(unusedQuickStarts(COUNTDOWN_QUICK_STARTS, []).length, COUNTDOWN_QUICK_STARTS.length);
});

test("a quick start whose name is already in use is hidden", () => {
  const names = unusedQuickStarts(COUNTER_QUICK_STARTS, ["Workouts"]).map((start) => start.name);
  assert.deepEqual(names, ["Glasses of water", "Push-ups"]);
});

test("name matching ignores case and surrounding spaces", () => {
  const names = unusedQuickStarts(COUNTDOWN_QUICK_STARTS, ["  focus ", "BREAK"]).map((start) => start.name);
  assert.deepEqual(names, ["Tea"]);
});

test("when every quick start is used, none are offered", () => {
  assert.deepEqual(unusedQuickStarts(COUNTDOWN_QUICK_STARTS, ["Focus", "Break", "Tea"]), []);
});

test("unrelated names do not hide anything", () => {
  assert.equal(unusedQuickStarts(COUNTER_QUICK_STARTS, ["Journal lines"]).length, COUNTER_QUICK_STARTS.length);
});
