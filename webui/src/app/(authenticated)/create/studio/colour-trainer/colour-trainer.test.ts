import { test } from "node:test";
import assert from "node:assert/strict";
import { rowsFor, weekTrend, type StudioRow } from "@/features/gym/studio/lib/results";

const TODAY = "2026-12-27";
const row = (activity: string, correct: number, total: number, day = TODAY): StudioRow => ({ day, activity, correct, total });

test("happy path: match results give this week's accuracy", () => {
  const rows = [row("colour.match", 80, 100), row("colour.match", 90, 100)];
  assert.equal(weekTrend(rowsFor(rows, "colour.match"), TODAY).now, 85);
});

test("match and opposite rounds are kept apart", () => {
  const rows = [row("colour.match", 80, 100), row("colour.opposite", 0, 1)];
  assert.equal(rowsFor(rows, "colour.match").length, 1);
  assert.equal(rowsFor(rows, "colour.opposite").length, 1);
});

test("empty state: no saved results means no percentage is shown", () => {
  assert.deepEqual(weekTrend(rowsFor([], "colour.match"), TODAY), { now: null, before: null });
});

test("error path: a result from another drill is not counted", () => {
  const rows = [row("ear.easy.Octave", 1, 1), row("figure", 5, 5)];
  assert.deepEqual(rowsFor(rows, "colour.match"), []);
});
