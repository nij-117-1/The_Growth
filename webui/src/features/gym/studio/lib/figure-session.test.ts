import { test } from "node:test";
import assert from "node:assert/strict";
import { durationText, figureSummary, planText } from "./figure-session";
import type { StudioRow } from "./results";

const TODAY = "2026-12-27";
const row = (activity: string, correct: number, day = TODAY): StudioRow => ({ day, activity, correct, total: correct });

test("happy path: the plan says poses, time per pose and total time", () => {
  assert.equal(planText(60, 5), "5 poses × 1 min = 5 min");
});

test("boundary: durations under a minute, exact minutes and mixed minutes", () => {
  assert.equal(durationText(30), "30 sec");
  assert.equal(durationText(60), "1 min");
  assert.equal(durationText(150), "2 min 30 sec");
  assert.equal(durationText(300), "5 min");
});

test("boundary: 30 seconds over 5 poses is 2 min 30 sec, not rounded", () => {
  assert.equal(planText(30, 5), "5 poses × 30 sec = 2 min 30 sec");
});

test("boundary: the week covers today and the 6 days before, and nothing older", () => {
  const rows = [row("figure", 5, "2026-12-21"), row("figure", 3, "2026-12-20")];
  assert.deepEqual(figureSummary(rows, TODAY).week, { sessions: 1, poses: 5 });
  assert.deepEqual(figureSummary(rows, TODAY).all, { sessions: 2, poses: 8 });
});

test("accuracy: other drills and figure-like names do not count as figure sessions", () => {
  const rows = [row("figure", 5), row("figure-timer", 9), row("figures", 9), row("colour.match", 4)];
  assert.deepEqual(figureSummary(rows, TODAY).all, { sessions: 1, poses: 5 });
});

test("empty: no saved results gives zero sessions", () => {
  assert.deepEqual(figureSummary([], TODAY), { week: { sessions: 0, poses: 0 }, all: { sessions: 0, poses: 0 } });
});
