import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeLog, type PracticeEntry } from "./log";
import { checkInDue, sessionSteps } from "./session";

const now = new Date(2026, 0, 10, 12);
const entry = (kind: PracticeEntry["kind"], at: Date): PracticeEntry => ({ at: at.toISOString(), kind, activity: "x", correct: 1, total: 1, ms: null });

test("steps are done from today's log and the due count", () => {
  const steps = sessionSteps([entry("memory", now), entry("think", new Date(2026, 0, 9, 12))], 0, "2026-01-10");
  assert.deepEqual(steps.map((step) => step.done), [true, true, false]);
  // One answered question is not a drill; a finished set is.
  assert.equal(sessionSteps([entry("think", now)], 0, "2026-01-10")[2].done, false);
  assert.equal(sessionSteps([{ ...entry("think", now), activity: "set:daily" }], 0, "2026-01-10")[2].done, true);
  assert.equal(sessionSteps([], null, "2026-01-10")[0].done, false);
});

test("check-in is due after 30 days", () => {
  assert.equal(checkInDue([], now), true);
  assert.equal(checkInDue([entry("check", new Date(2026, 0, 1))], now), false);
  assert.equal(checkInDue([entry("check", new Date(2025, 10, 1))], now), true);
});

test("damaged log entries are dropped and scores clamped", () => {
  const log = normalizeLog([null, { at: "no" }, { ...entry("think", now), correct: 9, total: 2, ms: -1 }]);
  assert.equal(log.length, 1);
  assert.equal(log[0].correct, 2);
  assert.equal(log[0].ms, null);
});
