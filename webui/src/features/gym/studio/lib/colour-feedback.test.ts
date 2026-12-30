import { test } from "node:test";
import assert from "node:assert/strict";
import { closenessWord, matchFeedback, oppositeHue, practiceSummary, signedGap } from "./colour-feedback";
import type { StudioRow } from "./results";

const TODAY = "2026-12-30";
const row = (activity: string, correct: number, total: number, day = TODAY): StudioRow => ({ day, activity, correct, total });

test("happy path: hue gaps wrap round the wheel", () => {
  assert.equal(signedGap("h", { h: 355, s: 0, l: 0 }, { h: 5, s: 0, l: 0 }), 10);
  assert.equal(signedGap("h", { h: 5, s: 0, l: 0 }, { h: 355, s: 0, l: 0 }), -10);
  assert.equal(signedGap("s", { h: 0, s: 40, l: 0 }, { h: 0, s: 55, l: 0 }), 15);
});

test("feedback names the slider, how far off and which way, with both numbers", () => {
  const lines = matchFeedback({ h: 270, s: 60, l: 40 }, { h: 282, s: 52, l: 40 });
  assert.equal(lines[0], "Hue: 12° past the target (target 270°, yours 282°).");
  assert.equal(lines[1], "Saturation: 8% too low (target 60%, yours 52%).");
  assert.equal(lines[2], "Lightness: right on (target 40%, yours 40%).");
});

test("feedback says short of the target for a hue set too low", () => {
  assert.match(matchFeedback({ h: 100, s: 50, l: 50 }, { h: 90, s: 50, l: 50 })[0], /^Hue: 10° short of the target/);
});

test("closeness words follow the score bands", () => {
  assert.equal(closenessWord(95), "Almost the same");
  assert.equal(closenessWord(80), "Close");
  assert.equal(closenessWord(55), "Not far off");
  assert.equal(closenessWord(10), "Quite different");
});

test("opposite hue is 180 degrees round, wrapping past 360", () => {
  assert.equal(oppositeHue(200), 20);
  assert.equal(oppositeHue(0), 180);
  assert.equal(oppositeHue(359), 179);
});

test("summary: today's average and the week trend for one drill only", () => {
  const rows = [
    row("colour.match", 80, 100),
    row("colour.match", 90, 100, "2026-12-20"),
    row("colour.opposite", 0, 1),
  ];
  const summary = practiceSummary(rows, TODAY, "colour.match");
  assert.deepEqual(summary.today, { checks: 1, percent: 80 });
  assert.equal(summary.week.now, 80);
  assert.equal(summary.week.before, 90);
  assert.equal(summary.count, 2);
});

test("empty state: no saved results gives no today line and no percentage", () => {
  assert.deepEqual(practiceSummary([], TODAY, "colour.match"), { week: { now: null, before: null }, today: null, count: 0 });
});

test("error path: results from another drill are not counted, and a day with zero total is not shown", () => {
  const rows = [row("ear.easy.Octave", 1, 1), row("colour.opposite", 0, 0)];
  assert.deepEqual(practiceSummary(rows, TODAY, "colour.match"), { week: { now: null, before: null }, today: null, count: 0 });
  assert.equal(practiceSummary(rows, TODAY, "colour.opposite").today, null);
});
