import { test } from "node:test";
import assert from "node:assert/strict";
import { recentScores, slotMarks, suggestNext } from "./rhythm-feedback";
import type { StudioRow } from "./results";

// At 60 bpm a sixteenth is 0.25 s, so the claps of [0, 4, 8, 12] fall at 0, 1, 2 and 3 seconds.
const SLOTS = [0, 4, 8, 12];
const marksAt = (marks: ReturnType<typeof slotMarks>) => marks.map((m, slot) => ({ slot, mark: m.mark, extra: m.extra })).filter((m) => m.mark || m.extra);

test("taps on the claps are all marked on time", () => {
  const marks = slotMarks(SLOTS, 60, [0, 1, 2, 3]);
  assert.deepEqual(
    marksAt(marks),
    [0, 4, 8, 12].map((slot) => ({ slot, mark: "on", extra: 0 })),
  );
  assert.equal(marks.filter((m) => m.sounds).length, 4);
});

test("a tap well before or after its clap is early or late", () => {
  const early = slotMarks(SLOTS, 60, [-0.1, 1, 2, 3]);
  assert.equal(early[0].mark, "early");
  const late = slotMarks(SLOTS, 60, [0, 1, 2.1, 3]);
  assert.equal(late[8].mark, "late");
});

test("a clap with no tap is missed, and silent sixteenths stay empty", () => {
  const marks = slotMarks(SLOTS, 60, [0, 1, 3]);
  assert.equal(marks[8].mark, "missed");
  assert.equal(marks[8].sounds, true);
  assert.equal(marks[1].mark, null);
  assert.equal(marks[1].sounds, false);
});

test("an extra tap lands on the sixteenth it was closest to, and is clamped to the bar", () => {
  const marks = slotMarks(SLOTS, 60, [0, 0.5, 1, 2, 3, 9]);
  assert.equal(marks[2].extra, 1);
  assert.equal(marks[2].mark, null);
  assert.equal(marks[15].extra, 1);
});

test("no taps marks every clap missed", () => {
  const marks = slotMarks(SLOTS, 60, []);
  assert.deepEqual(
    marksAt(marks).map((m) => m.mark),
    ["missed", "missed", "missed", "missed"],
  );
});

const row = (activity: string, correct: number, total: number): StudioRow => ({ day: "2026-12-27", activity, correct, total });

test("recent scores keep one level, skip empty rounds, and show the last seven", () => {
  const rows = [
    row("rhythm.Easy", 50, 100),
    row("rhythm.Medium", 90, 100),
    row("rhythm.Easy", 0, 0),
    ...Array.from({ length: 8 }, (_, i) => row("rhythm.Easy", i * 10, 100)),
  ];
  assert.deepEqual(recentScores(rows, "rhythm.Easy"), [10, 20, 30, 40, 50, 60, 70]);
  assert.deepEqual(recentScores([], "rhythm.Easy"), []);
});

test("suggests the next level only from 85 and only below Hard", () => {
  assert.equal(suggestNext("Easy", 84), null);
  assert.equal(suggestNext("Easy", 85), "Medium");
  assert.equal(suggestNext("Medium", 100), "Hard");
  assert.equal(suggestNext("Hard", 100), null);
});
