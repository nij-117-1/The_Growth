/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/lib/results.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { weakest, weekTrend, type StudioRow } from "./results";

const row = (day: string, correct: number, total: number, activity = "ear.pair.Octave"): StudioRow => ({ day, activity, correct, total });

test("week trend counts exactly the last 7 days as 'now' and the 7 before as 'before'", () => {
  // today is 2026-12-25: 'now' is 12-19..12-25, 'before' is 12-12..12-18.
  const rows = [
    row("2026-12-19", 1, 1), // first day of 'now'
    row("2026-12-18", 0, 1), // last day of 'before'
    row("2026-12-12", 1, 1), // first day of 'before'
    row("2026-12-11", 0, 1), // outside both windows
    row("2026-12-26", 0, 1), // after today: not 'now'
  ];
  assert.deepEqual(weekTrend(rows, "2026-12-25"), { now: 100, before: 50 });
});

test("week trend works across a month boundary", () => {
  // today is 2027-01-03: 'now' is 2026-12-28..2027-01-03.
  const rows = [row("2026-12-28", 1, 2), row("2027-01-03", 0, 2), row("2026-12-27", 1, 1)];
  assert.deepEqual(weekTrend(rows, "2027-01-03"), { now: 25, before: 100 });
});

test("week trend rounds to the nearest whole percent", () => {
  const third = [row("2026-12-25", 1, 3)];
  const twoThirds = [row("2026-12-25", 2, 3)];
  assert.equal(weekTrend(third, "2026-12-25").now, 33);
  assert.equal(weekTrend(twoThirds, "2026-12-25").now, 67);
});

test("week trend is empty for a week with no answers", () => {
  const rows = [row("2026-12-01", 1, 1)];
  assert.deepEqual(weekTrend(rows, "2026-12-25"), { now: null, before: null });
});

test("weakest returns at most the requested number, worst first", () => {
  const rows = [
    ...[0, 0, 0].map(() => row("2026-12-25", 0, 1, "ear.pair.A")),
    ...[0, 0, 1].map((correct) => row("2026-12-25", correct, 1, "ear.pair.B")),
    ...[0, 0, 0].map(() => row("2026-12-25", 0, 1, "ear.pair.C")),
  ];
  assert.deepEqual(weakest(rows, "ear.pair"), ["A", "C"]);
  assert.deepEqual(weakest(rows, "ear.pair", 1), ["A"]);
});

test("weakest only looks at the last 60 answers", () => {
  const old = Array.from({ length: 3 }, () => row("2026-12-01", 0, 1, "ear.pair.Old"));
  const recent = Array.from({ length: 60 }, () => row("2026-12-25", 1, 1, "ear.pair.Fine"));
  assert.deepEqual(weakest([...old, ...recent], "ear.pair"), []);
});

test("weakest ignores rows with no answer name", () => {
  const rows = Array.from({ length: 3 }, () => row("2026-12-25", 0, 1, "ear.pair"));
  assert.deepEqual(weakest(rows, "ear.pair"), []);
});
