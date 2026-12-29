import { test } from "node:test";
import assert from "node:assert/strict";
import { rowsFor, weekTrend, type StudioRow } from "@/features/gym/studio/lib/results";
import { hitWindow, onsetTimes, scoreTaps } from "@/features/gym/studio/lib/rhythm";

const TODAY = "2026-12-27";
const row = (activity: string, correct: number, total: number, day = TODAY): StudioRow => ({ day, activity, correct, total });

test("hit window: floor at fast tempos, cap for wide gaps, default with one note", () => {
  const cases: Array<[string, number[], number]> = [
    ["no notes", [], 0.18],
    ["one note", [0], 0.18],
    ["close notes hit the 60 ms floor", [0, 0.05], 0.06],
    ["60% of a 0.2 s gap", [0, 0.2], 0.12],
    ["wide gaps are capped at 180 ms", [0, 1, 2], 0.18],
  ];
  for (const [name, expected, window] of cases) {
    assert.ok(Math.abs(hitWindow(expected) - window) < 1e-9, name);
  }
});

test("a tap exactly at the window edge counts, just beyond it does not", () => {
  const edge = scoreTaps([0], [0.18]);
  assert.equal(edge.hits, 1);
  assert.equal(edge.score, 50, "edge hits get half credit");

  const beyond = scoreTaps([0], [0.181]);
  assert.deepEqual({ hits: beyond.hits, missed: beyond.missed, extra: beyond.extra, score: beyond.score }, { hits: 0, missed: 1, extra: 1, score: 0 });
});

test("early taps give a negative offset and still score full marks inside the inner 30%", () => {
  const early = scoreTaps([1], [0.95]);
  assert.equal(early.offsetMs, -50);
  assert.equal(early.score, 100);
});

test("one extra tap costs half a note's credit", () => {
  const notes = onsetTimes([0, 4, 8, 12], 60); // 0, 1, 2, 3 seconds
  const score = scoreTaps(notes, [...notes, 0.5]);
  assert.equal(score.extra, 1);
  assert.equal(score.score, 88); // (4 - 0.5) / 4 = 87.5, rounded
});

test("score is rounded to a whole number out of 100", () => {
  const score = scoreTaps([0, 1, 2], [0, 1]);
  assert.equal(score.score, 67);
});

test("no notes and one tap: nothing to hit, one extra, score 0", () => {
  assert.deepEqual(scoreTaps([], [0.1]), { score: 0, hits: 0, missed: 0, extra: 1, offsetMs: 0 });
});

test("a tap is matched to the nearest note, so the other note is missed", () => {
  // Window is 0.12 s. The tap at 0.11 is 0.09 from the second note and 0.11 from the first.
  const score = scoreTaps([0, 0.2], [0.11]);
  assert.equal(score.hits, 1);
  assert.equal(score.missed, 1);
  assert.equal(score.offsetMs, -90);
});

test("one note cannot be hit by two taps", () => {
  const score = scoreTaps([0], [-0.01, 0.01]);
  assert.equal(score.hits, 1);
  assert.equal(score.extra, 1);
});

test("rowsFor keeps levels apart and does not match a longer name with the same start", () => {
  const rows = [row("rhythm.Easy", 1, 1), row("rhythm.Easy.x", 1, 1), row("rhythm.EasyX", 0, 1), row("rhythm.Medium", 0, 1)];
  assert.deepEqual(
    rowsFor(rows, "rhythm.Easy").map((r) => r.activity),
    ["rhythm.Easy", "rhythm.Easy.x"],
  );
});

test("weekly trend ignores rows with no answers, so a zero-total row shows no percentage", () => {
  assert.deepEqual(weekTrend([row("rhythm.Easy", 0, 0)], TODAY), { now: null, before: null });
});
