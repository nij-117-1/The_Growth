import { test } from "node:test";
import assert from "node:assert/strict";
import { PATTERNS, SLOTS, barSeconds, describePattern, hitWindow, matchTaps, onsetTimes, scoreTaps } from "./rhythm";

test("matchTaps lists each pair and the taps that matched nothing", () => {
  const match = matchTaps([0, 1], [0.02, 0.5, 1.01]);
  assert.equal(match.window, 0.18);
  // Closest pair first: note 1 with tap 2 (0.01 s) before note 0 with tap 0 (0.02 s).
  assert.deepEqual(match.pairs.map((p) => [p.note, p.tap]), [[1, 2], [0, 0]]);
  assert.deepEqual(match.extra, [1]);
  assert.ok(Math.abs(match.pairs[1].offset - 0.02) < 1e-9);
});

const notes = onsetTimes([0, 4, 8, 12], 60);

test("timing", () => {
  assert.deepEqual(notes, [0, 1, 2, 3]);
  assert.equal(barSeconds(60), 4);
  assert.equal(describePattern([0, 6, 13]), "1, and of 2, e of 4");
  assert.ok(PATTERNS.every((p) => p.slots.every((s, i) => s < SLOTS && (i === 0 || s > p.slots[i - 1]))));
  assert.equal(hitWindow(notes), 0.18);
  assert.ok(hitWindow(onsetTimes([0, 1, 2], 120)) < 0.125);
});

test("perfect, late, missed, extra and none", () => {
  assert.deepEqual(scoreTaps(notes, notes), { score: 100, hits: 4, missed: 0, extra: 0, offsetMs: 0 });
  const late = scoreTaps(notes, notes.map((t) => t + 0.1));
  assert.equal(late.offsetMs, 100);
  assert.ok(late.score < 100 && late.score >= 50);
  assert.deepEqual(scoreTaps(notes, [0, 1]), { score: 50, hits: 2, missed: 2, extra: 0, offsetMs: 0 });
  assert.equal(scoreTaps(notes, [...notes, 0.5, 1.5]).score, 75);
  assert.equal(scoreTaps(notes, []).score, 0);
  assert.equal(scoreTaps(notes, Array.from({ length: 40 }, (_, i) => i / 10)).score, 0);
});

test("one tap cannot count twice", () => {
  assert.equal(scoreTaps([0, 0.1], [0.05]).hits, 1);
});
