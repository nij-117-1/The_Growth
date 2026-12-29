import { test } from "node:test";
import assert from "node:assert/strict";
import { rowsFor, weekTrend, type StudioRow } from "@/features/gym/studio/lib/results";
import { clock } from "@/features/gym/studio/lib/pose";

const TODAY = "2026-12-27";
const row = (activity: string, correct: number, total: number, day = TODAY): StudioRow => ({ day, activity, correct, total });

test("happy path: the timer shows minutes and seconds", () => {
  assert.equal(clock(30), "0:30");
  assert.equal(clock(60), "1:00");
  assert.equal(clock(300), "5:00");
});

test("boundary: the countdown pads seconds and rolls over at each minute", () => {
  const cases: Array<[number, string]> = [
    [0, "0:00"],
    [9, "0:09"],
    [59, "0:59"],
    [61, "1:01"],
    [120, "2:00"],
    [600, "10:00"],
  ];
  for (const [seconds, text] of cases) assert.equal(clock(seconds), text);
});

test("boundary: a figure result never matches a different drill whose name starts with figure", () => {
  const rows = [row("figure", 3, 5), row("figures", 1, 5), row("figure-timer", 1, 5), row("figurine", 1, 5)];
  assert.deepEqual(rowsFor(rows, "figure").map((r) => r.activity), ["figure"]);
});

test("accuracy: only figure sessions count, so other drills do not change the figure percentage", () => {
  const rows = [row("figure", 3, 5), row("colour.match", 0, 100)];
  assert.equal(weekTrend(rowsFor(rows, "figure"), TODAY).now, 60);
});

test("a finished session counts as every pose drawn", () => {
  const rows = [row("figure", 5, 5)];
  assert.equal(weekTrend(rowsFor(rows, "figure"), TODAY).now, 100);
});

test("empty state: no finished sessions shows no percentage", () => {
  assert.deepEqual(weekTrend(rowsFor([], "figure"), TODAY), { now: null, before: null });
});

test("error path: a result from another drill is not counted as a figure session", () => {
  const rows = [row("colour.match", 80, 100), row("rhythm.Easy", 90, 100)];
  assert.deepEqual(rowsFor(rows, "figure"), []);
});
