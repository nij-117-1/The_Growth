import assert from "node:assert/strict";
import { test } from "node:test";
import { progressSummary, PROGRESS_WINDOW } from "./progress";
import type { ExtemporeRating } from "./rating";
import type { ExtemporeTake } from "./take";

const rating = (scores: [number, number, number, number]): ExtemporeRating => ({
  point_reasoning: "p",
  structure_reasoning: "s",
  delivery_reasoning: "d",
  time_reasoning: "t",
  point_score: scores[0],
  structure_score: scores[1],
  delivery_score: scores[2],
  time_score: scores[3],
  strongest: "x",
  next_step: "y",
});

/** Only the fields progressSummary reads; the rest of a take is not needed here. */
function take(day: number, options: { self?: [number, number, number, number]; ai?: [number, number, number, number]; legacy?: boolean } = {}): ExtemporeTake {
  return {
    id: `t${day}`,
    at: `2026-12-${String(day).padStart(2, "0")}T10:00:00.000Z`,
    legacy: options.legacy,
    self: options.self ? { scores: { point: options.self[0], structure: options.self[1], delivery: options.self[2], time: options.self[3] }, note: "" } : undefined,
    ai: options.ai ? { rating: rating(options.ai), ratedAt: "", basis: "" } : undefined,
  } as unknown as ExtemporeTake;
}

test("no takes gives no averages", () => {
  assert.deepEqual(progressSummary([]), { takes: 0, compared: 0, you: null, ai: null });
});

test("only takes with both a self-rating and an AI rating are compared", () => {
  const takes = [take(1, { self: [3, 3, 3, 3] }), take(2, { ai: [4, 4, 4, 4] }), take(3, { self: [2, 2, 2, 2], ai: [4, 4, 4, 4] })];
  const summary = progressSummary(takes);
  assert.equal(summary.takes, 3);
  assert.equal(summary.compared, 1);
  assert.equal(summary.you, 2);
  assert.equal(summary.ai, 4);
});

test("earlier rehearsals are never compared", () => {
  const summary = progressSummary([take(1, { self: [5, 5, 5, 5], ai: [5, 5, 5, 5], legacy: true })]);
  assert.equal(summary.takes, 1);
  assert.equal(summary.compared, 0);
  assert.equal(summary.you, null);
});

test("averages cover only the latest takes, newest first", () => {
  const takes = [
    take(1, { self: [1, 1, 1, 1], ai: [1, 1, 1, 1] }),
    take(2, { self: [5, 5, 5, 5], ai: [3, 3, 3, 3] }),
    take(3, { self: [4, 4, 4, 4], ai: [4, 4, 4, 4] }),
  ];
  const summary = progressSummary(takes, 2);
  assert.equal(summary.compared, 2);
  assert.equal(summary.you, 4.5);
  assert.equal(summary.ai, 3.5);
});

test("the default window is five takes", () => {
  const takes = Array.from({ length: 8 }, (_, index) => take(index + 1, { self: [3, 3, 3, 3], ai: [3, 3, 3, 3] }));
  assert.equal(progressSummary(takes).compared, PROGRESS_WINDOW);
});

test("averages are rounded to one decimal place", () => {
  const takes = [take(1, { self: [4, 4, 4, 3], ai: [3, 3, 3, 3] }), take(2, { self: [4, 4, 4, 4], ai: [3, 3, 3, 4] })];
  const summary = progressSummary(takes);
  // Each take's average is rounded first: 3.75 → 3.8 and 4 → 4; 3 and 3.25 → 3.3. Then the two are averaged.
  assert.equal(summary.you, 3.9);
  assert.equal(summary.ai, 3.2);
});
