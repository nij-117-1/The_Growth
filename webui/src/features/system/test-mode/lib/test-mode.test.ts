// Run from webui/: node -e "require('jiti')(process.cwd())('./src/features/system/test-mode/lib/test-mode.test.ts')"
import test from "node:test";
import assert from "node:assert/strict";
import type { Attempt } from "../../subskills/lib/stage";
import { formatClock, isLate, secondsLeft, timeLimitSeconds, deadlineMs } from "./time";
import { gradeSet, isResolved, type GivenAnswer } from "./grading";
import { testGate } from "./gate";
import { setActivityEntry } from "./set-entry";
import { entryXp } from "../../../activity-log/lib/practice-xp";
import { score } from "../../../activity-log/lib/xp";

const keys = [{ correct_answer: "A" }, { correct_answer: "B" }, { correct_answer: "C" }];
const a = (selected?: string, extra: Partial<GivenAnswer> = {}): GivenAnswer => ({
  selected,
  wrongTries: 0,
  hintUsed: false,
  shown: false,
  ...extra,
});

test("time limit: per question by difficulty, extra time added", () => {
  assert.equal(timeLimitSeconds(1, 4, 0), 180);
  assert.equal(timeLimitSeconds(2, 3, 0), 180);
  assert.equal(timeLimitSeconds(3, 2, 50), 270);
  assert.equal(timeLimitSeconds(4, 1, 100), 240);
});

test("the clock counts from the server start time, and never goes below 0", () => {
  const start = Date.parse("2027-01-01T10:00:00Z");
  const end = deadlineMs(start, 120);
  assert.equal(secondsLeft(end, start + 30_000), 90);
  assert.equal(secondsLeft(end, start + 999_999), 0);
});

test("a reload keeps the time left, because it is computed from the same deadline", () => {
  const start = Date.parse("2027-01-01T10:00:00Z");
  const end = deadlineMs(start, 180);
  assert.equal(secondsLeft(end, start + 60_000), secondsLeft(end, start + 60_000));
  assert.equal(secondsLeft(end, start + 60_000), 120);
});

test("late means more than the grace after the limit", () => {
  const end = 1_000_000;
  assert.equal(isLate(end + 30_000, end), false);
  assert.equal(isLate(end + 30_001, end), true);
});

test("clock text", () => {
  assert.equal(formatClock(65), "1:05");
  assert.equal(formatClock(9), "0:09");
  assert.equal(formatClock(-3), "0:00");
});

test("practice: a fully right set gives 100%, no help", () => {
  const g = gradeSet(keys, [a("A"), a("B"), a("C")], "practice");
  assert.equal(g.percent, 100);
  assert.equal(g.helped, false);
});

test("practice: a hint halves that question's credit, a retry too", () => {
  const g = gradeSet(keys, [a("A", { hintUsed: true }), a("B", { wrongTries: 1 }), a("C")], "practice");
  assert.equal(g.credit, 0.5 + 0.5 + 1);
  assert.equal(g.percent, 67); // 2 of 3 credit points
  assert.equal(g.helped, true);
});

test("practice: answer shown counts 0 for the set, even when the pick was right", () => {
  const g = gradeSet(keys, [a("A", { shown: true }), a("B"), a("C")], "practice");
  assert.equal(g.percent, 67);
});

test("test: help fields are ignored, one try is the only counted answer", () => {
  const g = gradeSet(keys, [a("A", { hintUsed: true, wrongTries: 2 }), a("B"), a("C")], "test");
  assert.equal(g.percent, 100);
  assert.equal(g.helped, false);
});

test("a missing answer counts as wrong, for example at time up", () => {
  const g = gradeSet(keys, [a("A"), a(undefined), a(undefined)], "test");
  assert.equal(g.percent, 33);
  assert.equal(g.rightCount, 1);
});

test("practice: a wrong pick with no retry or reveal is still open", () => {
  assert.equal(isResolved(keys[0], a("B")), false);
  assert.equal(isResolved(keys[0], a("B", { wrongTries: 1 })), false);
  assert.equal(isResolved(keys[0], a("B", { shown: true })), true);
  assert.equal(isResolved(keys[0], a("A")), true);
  assert.equal(isResolved(keys[0], undefined), false);
});

test("gate: no earlier test, or a test of 70% or more, is open", () => {
  assert.equal(testGate([]).allowed, true);
  const good: Attempt[] = [{ at: "", day: "", stage: "normal", percent: 80, mode: "test", helped: false }];
  assert.equal(testGate(good).allowed, true);
});

test("gate: after a test under 70%, one practice is needed first", () => {
  const weak: Attempt[] = [{ at: "", day: "", stage: "normal", percent: 55, mode: "test", helped: false }];
  const gate = testGate(weak);
  assert.equal(gate.allowed, false);
  assert.match(gate.reason ?? "", /55%/);
  const practiceAttempt: Attempt = { at: "", day: "", stage: "normal", percent: 60, mode: "practice", helped: false };
  const after = [...weak, practiceAttempt];
  assert.equal(testGate(after).allowed, true);
});

test("log entry: one per set, neutral label, XP from the measured table", () => {
  const entry = setActivityEntry({ setId: "s1", day: "2027-01-01", at: "2027-01-01T10:00:00Z", difficulty: 3, count: 3, percent: 90, late: false });
  assert.ok(entry);
  assert.equal(entry.key, "mcq-set:s1");
  assert.equal(entry.label, "MCQ set, 3 questions");
  assert.equal(entryXp(entry), 20 + 25);
  assert.equal(score([entry]).total, 45);
});

test("a late test has no log entry, so no XP", () => {
  assert.equal(
    setActivityEntry({ setId: "s2", day: "2027-01-01", at: "", difficulty: 3, count: 3, percent: 90, late: true }),
    null,
  );
});
