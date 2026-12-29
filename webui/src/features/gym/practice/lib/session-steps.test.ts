import { test } from "node:test";
import assert from "node:assert/strict";
import type { PracticeEntry } from "./log";
import { checkInDue, sessionSteps, type SessionStep } from "./session";
import { logPractice, readPracticeLog } from "./store";

const TODAY = "2026-01-10";
const DAY_MS = 86_400_000;
const noon = (day: number) => new Date(2026, 0, day, 12);
const entry = (kind: PracticeEntry["kind"], at: Date, activity = "x"): PracticeEntry => ({
  at: at.toISOString(),
  kind,
  activity,
  correct: 1,
  total: 1,
  ms: null,
});
const nextStep = (steps: SessionStep[]) => steps.find((step) => !step.done)?.id ?? null;

test("review detail wording follows the due count", () => {
  const cases: Array<[number | null, string]> = [
    [null, "The due count could not be loaded."],
    [0, "Nothing is due."],
    [1, "1 item due."],
    [2, "2 items due."],
    [12, "12 items due."],
  ];
  for (const [due, detail] of cases) {
    assert.equal(sessionSteps([], due, TODAY)[0].detail, detail, `due=${String(due)}`);
  }
});

test("review is done only when nothing is due, not when the count is unknown", () => {
  assert.equal(sessionSteps([], 0, TODAY)[0].done, true);
  assert.equal(sessionSteps([], 1, TODAY)[0].done, false);
  assert.equal(sessionSteps([], null, TODAY)[0].done, false);
});

test("the three steps keep their order and links", () => {
  const steps = sessionSteps([], 3, TODAY);
  assert.deepEqual(
    steps.map((step) => [step.id, step.href]),
    [
      ["review", "/remember/memory-revision"],
      ["memory", "/remember/memory"],
      ["think", "/think/daily"],
    ],
  );
});

test("the next step is the first one not done, and none once all are done", () => {
  const todayAt = new Date(2026, 0, 10, 9);
  assert.equal(nextStep(sessionSteps([], 2, TODAY)), "review");
  assert.equal(nextStep(sessionSteps([], 0, TODAY)), "memory");
  assert.equal(nextStep(sessionSteps([entry("memory", todayAt)], 0, TODAY)), "think");
  const allDone = [entry("memory", todayAt), entry("think", todayAt, "set:daily")];
  assert.equal(nextStep(sessionSteps(allDone, 0, TODAY)), null);
});

test("a step counts only when its practice is from today", () => {
  const cases: Array<[string, PracticeEntry[], string, boolean]> = [
    ["memory today", [entry("memory", noon(10))], "memory", true],
    ["memory yesterday", [entry("memory", noon(9))], "memory", false],
    ["think set yesterday", [entry("think", noon(9), "set:daily")], "think", false],
    ["think set today", [entry("think", noon(10), "set:daily")], "think", true],
    ["think single answer today", [entry("think", noon(10), "focus")], "think", false],
    ["memory entry under think step", [entry("memory", noon(10), "set:daily")], "think", false],
    ["think entry under memory step", [entry("think", noon(10), "set:daily")], "memory", false],
  ];
  for (const [name, log, stepId, done] of cases) {
    const step = sessionSteps(log, 1, TODAY).find((candidate) => candidate.id === stepId);
    assert.equal(step?.done, done, name);
  }
});

test("a check-in is due at exactly 30 days, and not one millisecond earlier", () => {
  const now = noon(10);
  const exactly30 = new Date(now.getTime() - 30 * DAY_MS);
  const justUnder30 = new Date(now.getTime() - 30 * DAY_MS + 1);
  assert.equal(checkInDue([entry("check", exactly30)], now), true);
  assert.equal(checkInDue([entry("check", justUnder30)], now), false);
});

test("a check-in does not count when it is another kind, or the date is unreadable", () => {
  const now = noon(10);
  assert.equal(checkInDue([entry("memory", noon(9))], now), true);
  assert.equal(checkInDue([{ ...entry("check", noon(9)), at: "not a date" }], now), true);
});

test("practice logs are kept per user", async () => {
  // Uses the temp DATA_DIR set by the test runner, so no real data is read.
  const alice = `alice-${process.pid}`;
  const bob = `bob-${process.pid}`;
  await logPractice(alice, { kind: "think", activity: "set:daily", correct: 0, total: 0, ms: null });
  await logPractice(alice, { kind: "memory", activity: "palace", correct: 3, total: 4, ms: 1200 });

  const aliceLog = await readPracticeLog(alice);
  assert.equal(aliceLog.length, 2);
  assert.deepEqual(
    aliceLog.map((item) => item.kind),
    ["think", "memory"],
  );
  assert.deepEqual(await readPracticeLog(bob), []);
});

test("an unknown user has an empty log and no steps done", async () => {
  const log = await readPracticeLog(`nobody-${process.pid}`);
  assert.deepEqual(log, []);
  assert.equal(nextStep(sessionSteps(log, 0, TODAY)), "memory");
});
