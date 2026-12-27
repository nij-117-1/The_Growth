import { test } from "node:test";
import assert from "node:assert/strict";
import { rowsFor, weekTrend, type StudioRow } from "@/features/gym/studio/lib/results";
import { PATTERNS, onsetTimes, scoreTaps } from "@/features/gym/studio/lib/rhythm";

const TODAY = "2026-12-27";
const row = (activity: string, correct: number, total: number, day = TODAY): StudioRow => ({ day, activity, correct, total });

test("happy path: a rhythm tapped exactly on time scores 100", () => {
  const notes = onsetTimes(PATTERNS[0].slots, 90);
  assert.equal(scoreTaps(notes, notes).score, 100);
});

test("levels are kept apart in the progress note", () => {
  const rows = [row("rhythm.Easy", 100, 100), row("rhythm.Hard", 0, 100)];
  assert.equal(weekTrend(rowsFor(rows, "rhythm.Easy"), TODAY).now, 100);
  assert.equal(weekTrend(rowsFor(rows, "rhythm.Hard"), TODAY).now, 0);
});

test("empty state: no taps scores 0 and no saved results show no percentage", () => {
  const notes = onsetTimes(PATTERNS[0].slots, 90);
  assert.equal(scoreTaps(notes, []).score, 0);
  assert.deepEqual(weekTrend(rowsFor([], "rhythm.Easy"), TODAY), { now: null, before: null });
});

test("error path: taps far from every note score 0 and every note is missed", () => {
  const notes = onsetTimes(PATTERNS[0].slots, 90);
  const score = scoreTaps(notes, notes.map((t) => t + 5));
  assert.equal(score.score, 0);
  assert.equal(score.missed, notes.length);
});
