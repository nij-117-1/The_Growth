import { test } from "node:test";
import assert from "node:assert/strict";
import { rowsFor, weakest, weekTrend, type StudioRow } from "../../../../../features/gym/studio/lib/results";

const TODAY = "2026-12-27";
const row = (activity: string, correct: number, total: number, day = TODAY): StudioRow => ({ day, activity, correct, total });

test("happy path: answers are grouped by the mode they were given in", () => {
  const rows = [row("ear.easy.Octave", 1, 1), row("ear.easy.Octave", 0, 1), row("ear.pair.Octave", 1, 1)];
  assert.equal(rowsFor(rows, "ear.easy").length, 2);
  assert.equal(weekTrend(rowsFor(rows, "ear.easy"), TODAY).now, 50);
});

test("weakest answers come from the same mode, with at least three answers", () => {
  const rows = [
    row("ear.easy.Octave", 0, 1),
    row("ear.easy.Octave", 0, 1),
    row("ear.easy.Octave", 0, 1),
    row("ear.easy.Major 3rd", 3, 3),
    row("ear.pair.Octave", 0, 1),
    row("ear.pair.Octave", 0, 1),
    row("ear.pair.Octave", 0, 1),
  ];
  assert.deepEqual(weakest(rows, "ear.easy"), ["Octave"]);
  assert.deepEqual(weakest(rows.slice(0, 2), "ear.easy"), []);
});

test("empty state: no saved answers gives no weak answers and no percentage", () => {
  assert.deepEqual(weakest([], "ear.easy"), []);
  assert.deepEqual(weekTrend(rowsFor([], "ear.easy"), TODAY), { now: null, before: null });
});

test("error path: a row with no answer name is ignored when finding weak answers", () => {
  const rows = [row("ear.easy", 0, 3), row("ear.easy", 0, 3), row("ear.easy", 0, 3)];
  assert.deepEqual(weakest(rows, "ear.easy"), []);
});
