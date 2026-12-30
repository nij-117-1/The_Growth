import assert from "node:assert/strict";
import { test } from "node:test";
import { PATTERN_MINIMUM } from "./calm";
import { leadFor, progressPercent, strengthChange, type HelpRow, LEAD_MIN_TRIES } from "./patterns-view";

const help = (action: HelpRow["action"], tried: number, better: number): HelpRow => ({
  action,
  tried,
  better,
  before: null,
  after: null,
});

test("a skill that worked often enough leads the page", () => {
  const helps = [help("breathe", 5, 4), help("wait", 3, 1)];
  assert.deepEqual(leadFor(helps, 0), { kind: "help", action: "breathe", better: 4, tried: 5 });
});

test("one or two tries, or a skill that never helped, does not lead", () => {
  assert.equal(LEAD_MIN_TRIES, 3);
  assert.deepEqual(leadFor([help("wait", 2, 2)], 3), { kind: "progress", have: 3, need: PATTERN_MINIMUM });
  assert.deepEqual(leadFor([help("breathe", 1, 1)], 3), { kind: "progress", have: 3, need: PATTERN_MINIMUM });
  assert.deepEqual(leadFor([help("ground", 4, 0)], 3), { kind: "progress", have: 3, need: PATTERN_MINIMUM });
});

test("without a lead, progress to patterns shows until the minimum is reached", () => {
  assert.deepEqual(leadFor([], 0), { kind: "progress", have: 0, need: PATTERN_MINIMUM });
  assert.deepEqual(leadFor([], PATTERN_MINIMUM - 1), { kind: "progress", have: PATTERN_MINIMUM - 1, need: PATTERN_MINIMUM });
});

test("at the minimum with nothing to lead, the page says patterns are ready", () => {
  assert.deepEqual(leadFor([], PATTERN_MINIMUM), { kind: "ready" });
});

test("progress percent is clamped and rounded", () => {
  assert.equal(progressPercent(0, 10), 0);
  assert.equal(progressPercent(3, 10), 30);
  assert.equal(progressPercent(12, 10), 100);
  assert.equal(progressPercent(-1, 10), 0);
  assert.equal(progressPercent(1, 3), 33);
  assert.equal(progressPercent(5, 0), 100);
});

test("strength change is only given when both averages exist", () => {
  assert.equal(strengthChange(null, 3), null);
  assert.equal(strengthChange(2, null), null);
  assert.equal(strengthChange(2, 3), "lower");
  assert.equal(strengthChange(4, 3), "higher");
  assert.equal(strengthChange(3, 3), "same");
});
