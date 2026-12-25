import test from "node:test";
import assert from "node:assert/strict";
import { advice, bigJump, careReasons, dateProblem, DayLogSchema, isEmptyLog, saveLog, toCsv, week, weeklyLoads } from "./recovery";

const day = (date: string, more = {}) => ({
  date,
  sleepHours: null,
  soreness: null,
  energy: null,
  stress: null,
  sessionMinutes: null,
  effort: null,
  pain: false,
  note: "",
  ...more,
});

test("input is range-checked", () => {
  assert.ok(DayLogSchema.safeParse(day("2026-03-01", { sleepHours: 7.5, effort: 10 })).success);
  for (const bad of [{ date: "2026-02-30" }, { sleepHours: 25 }, { soreness: 0 }, { effort: 11 }, { sessionMinutes: 1.5 }, { note: "x".repeat(501) }]) {
    assert.equal(DayLogSchema.safeParse({ ...day("2026-03-01"), ...bad }).success, false, JSON.stringify(bad).slice(0, 40));
  }
  assert.ok(isEmptyLog(day("2026-03-01")));
  assert.ok(!isEmptyLog(day("2026-03-01", { pain: true })));
});

test("one entry per date, newest first, two years kept", () => {
  const logs = saveLog([day("2024-01-01"), day("2026-03-01", { energy: 1 })], day("2026-03-01", { energy: 5 }), "2026-03-02");
  assert.equal(logs.length, 1);
  assert.equal(logs[0].energy, 5);
  assert.ok(dateProblem("2026-03-03", "2026-03-02"));
  assert.ok(dateProblem("2024-01-01", "2026-03-02"));
  assert.equal(dateProblem("2026-03-02", "2026-03-02"), null);
});

test("no advice from an entry that says nothing about the body", () => {
  assert.equal(advice(day("2026-03-01", { sessionMinutes: 60, effort: 5 })), "unknown");
  assert.equal(advice(day("2026-03-01", { energy: 4 })), "normal");
  assert.equal(advice(day("2026-03-01", { pain: true })), "rest");
});

test("week and load cross a month end", () => {
  const logs = [day("2026-03-02", { sessionMinutes: 60, effort: 5 }), day("2026-02-23", { sessionMinutes: 30, effort: 4 })];
  assert.equal(week(logs, "2026-03-02")[0].date, "2026-02-24");
  assert.deepEqual(weeklyLoads(logs, "2026-03-02"), [300, 120, 0, 0]);
});

test("a big jump needs enough history", () => {
  assert.equal(bigJump([2000, 1000, 1000, 1000]), true);
  assert.equal(bigJump([1400, 1000, 1000, 1000]), false);
  assert.equal(bigJump([2000, 1000, 0, 0]), false);
  assert.equal(bigJump([500, 100, 100, 100]), false);
});

test("care is suggested for pain and lasting low energy", () => {
  const tired = ["01", "02", "03", "04", "05"].map((d) => day(`2026-03-${d}`, { energy: 2 }));
  assert.deepEqual(careReasons(tired, "2026-03-05"), ["exhaustion"]);
  assert.deepEqual(careReasons([day("2026-03-05", { pain: true })], "2026-03-05"), ["pain"]);
  assert.deepEqual(careReasons([day("2026-02-01", { pain: true })], "2026-03-05"), []);
});

test("downloaded notes cannot become formulas", () => {
  assert.ok(toCsv([day("2026-03-01", { note: '=1+1,"a"' })]).endsWith(`,no,"'=1+1,""a"""`));
});
