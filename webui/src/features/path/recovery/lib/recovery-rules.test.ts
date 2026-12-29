/**
 * Boundary and table tests for the body and recovery rules that recovery.test.ts does not cover:
 * the two-year keep window, reading saved data back, the 7-day and 28-day windows, the advice
 * levels, the reasons shown, care thresholds, and the CSV layout. Every date is fixed, so the
 * result does not depend on the clock.
 */
import test from "node:test";
import assert from "node:assert/strict";
import type { DayLog } from "../../types";
import {
  advice,
  bigJump,
  careReasons,
  dateProblem,
  dayName,
  KEEP_DAYS,
  load,
  longDayName,
  readableLogs,
  reasons,
  saveLog,
  toCsv,
  week,
  weeklyLoads,
} from "./recovery";

const TODAY = "2026-03-02";

const day = (date: string, more: Partial<DayLog> = {}): DayLog => ({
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

test("the keep window is exactly KEEP_DAYS (730) days", () => {
  assert.equal(KEEP_DAYS, 730);
  // 2024-03-03 is 729 days before TODAY, 2024-03-02 is 730 days before it.
  assert.equal(dateProblem("2024-03-03", TODAY), null);
  assert.equal(dateProblem("2024-03-02", TODAY), "That day is more than two years ago.");
  assert.equal(saveLog([], day("2024-03-03"), TODAY).length, 1);
  assert.equal(saveLog([], day("2024-03-02"), TODAY).length, 0);
});

test("saving drops older entries that have passed the keep window", () => {
  const logs = saveLog([day("2024-03-02", { energy: 3 }), day("2025-06-01", { energy: 4 })], day(TODAY, { energy: 5 }), TODAY);
  assert.deepEqual(
    logs.map((log) => log.date),
    [TODAY, "2025-06-01"],
  );
});

test("a future date is refused and today is allowed", () => {
  assert.equal(dateProblem("2026-03-03", TODAY), "You cannot log a day that has not happened yet.");
  assert.equal(dateProblem(TODAY, TODAY), null);
});

test("reading saved data skips invalid entries and sorts newest first", () => {
  const junk: unknown[] = [null, "x", 42, { date: "2026-02-30" }, { ...day("2026-03-01"), sleepHours: 30 }];
  const result = readableLogs([day("2026-02-01"), ...junk, day("2026-03-01"), day("2026-02-15")]);
  assert.deepEqual(
    result.map((log) => log.date),
    ["2026-03-01", "2026-02-15", "2026-02-01"],
  );
});

test("readableLogs of nothing is empty", () => {
  assert.deepEqual(readableLogs([]), []);
});

test("the advice levels follow the warning count", () => {
  const cases: [string, DayLog, ReturnType<typeof advice>][] = [
    ["no entry", day(TODAY), "unknown"],
    ["only minutes", day(TODAY, { sessionMinutes: 30, effort: 3 }), "unknown"],
    ["all good", day(TODAY, { sleepHours: 8, soreness: 1, energy: 5, stress: 1 }), "normal"],
    ["one warning", day(TODAY, { sleepHours: 5 }), "easy"],
    ["two warnings", day(TODAY, { energy: 2, stress: 4 }), "easy"],
    ["three warnings", day(TODAY, { sleepHours: 5, soreness: 4, energy: 2 }), "rest"],
    ["pain alone", day(TODAY, { pain: true, sleepHours: 8 }), "rest"],
  ];
  for (const [name, log, expected] of cases) {
    assert.equal(advice(name === "no entry" ? null : log), expected, name);
  }
});

test("the thresholds are 6 hours sleep, soreness 4, energy 2, stress 4", () => {
  assert.deepEqual(reasons(day(TODAY, { sleepHours: 6 })), []);
  assert.deepEqual(reasons(day(TODAY, { sleepHours: 5.9 })), ["you slept under 6 hours"]);
  assert.deepEqual(reasons(day(TODAY, { soreness: 3 })), []);
  assert.deepEqual(reasons(day(TODAY, { soreness: 4 })), ["you are very sore"]);
  assert.deepEqual(reasons(day(TODAY, { energy: 3 })), []);
  assert.deepEqual(reasons(day(TODAY, { energy: 2 })), ["your energy is low"]);
  assert.deepEqual(reasons(day(TODAY, { stress: 3 })), []);
  assert.deepEqual(reasons(day(TODAY, { stress: 4 })), ["your stress is high"]);
  assert.deepEqual(reasons(day(TODAY, { pain: true, energy: 1 })), ["you noted pain", "your energy is low"]);
});

test("load is minutes times effort, and zero unless both are logged", () => {
  const cases: [DayLog | undefined, number][] = [
    [undefined, 0],
    [day(TODAY), 0],
    [day(TODAY, { sessionMinutes: 60 }), 0],
    [day(TODAY, { effort: 7 }), 0],
    [day(TODAY, { sessionMinutes: 60, effort: 5 }), 300],
    [day(TODAY, { sessionMinutes: 0, effort: 10 }), 0],
  ];
  for (const [log, expected] of cases) assert.equal(load(log), expected);
});

test("the seven days end today and cover a year boundary", () => {
  const days = week([day("2026-01-01", { energy: 3 })], "2026-01-04");
  assert.deepEqual(
    days.map((item) => item.date),
    ["2025-12-29", "2025-12-30", "2025-12-31", "2026-01-01", "2026-01-02", "2026-01-03", "2026-01-04"],
  );
  assert.equal(days[3].log?.energy, 3);
  assert.equal(days[6].log, undefined);
});

test("weekly load uses 28 days, and skips future entries", () => {
  const logs = [
    day(TODAY, { sessionMinutes: 10, effort: 1 }), // age 0 -> block 0
    day("2026-02-23", { sessionMinutes: 10, effort: 2 }), // age 7 -> block 1
    day("2026-02-02", { sessionMinutes: 10, effort: 3 }), // age 28 -> dropped
    day("2026-02-03", { sessionMinutes: 10, effort: 4 }), // age 27 -> block 3
    day("2026-03-03", { sessionMinutes: 10, effort: 9 }), // future -> ignored
  ];
  assert.deepEqual(weeklyLoads(logs, TODAY), [10, 20, 0, 40]);
});

test("a jump needs more than 1.5 times the average of the weeks used", () => {
  assert.equal(bigJump([1500, 1000, 1000, 1000]), false);
  assert.equal(bigJump([1501, 1000, 1000, 1000]), true);
  assert.equal(bigJump([599, 100, 100, 0]), false, "under the floor of 600 is never a jump");
  assert.equal(bigJump([600, 100, 100, 0]), true, "at the floor and above 1.5 times the average");
  assert.equal(bigJump([1000, 1000, 500, 0]), false, "average of the used weeks is 750, so 1125 is needed");
});

test("care is suggested for pain within 6 days, not 7, and 5 low-energy days in 14", () => {
  assert.deepEqual(careReasons([day("2026-02-24", { pain: true })], TODAY), ["pain"], "6 days ago");
  assert.deepEqual(careReasons([day("2026-02-23", { pain: true })], TODAY), [], "7 days ago is not recent pain");
  const four = ["24", "25", "26", "27"].map((d) => day(`2026-02-${d}`, { energy: 1 }));
  assert.deepEqual(careReasons(four, TODAY), [], "four low days are not enough");
  const five = ["21", "22", "23", "24", "25"].map((d) => day(`2026-02-${d}`, { energy: 1 }));
  assert.deepEqual(careReasons(five, TODAY), ["exhaustion"], "five days in 14 counts");
  const old = ["10", "11", "12", "13", "14"].map((d) => day(`2026-02-${d}`, { energy: 1 }));
  assert.deepEqual(careReasons(old, TODAY), [], "days 16+ ago do not count");
});

test("the CSV has a fixed header, CRLF rows and empty cells for blanks", () => {
  const csv = toCsv([day("2026-03-01", { sleepHours: 7.5, pain: true }), day("2026-02-28")]);
  const lines = csv.split("\r\n");
  assert.equal(lines[0], "date,sleep_hours,soreness_1_to_5,energy_1_to_5,stress_1_to_5,session_minutes,effort_1_to_10,pain,note");
  assert.equal(lines[1], "2026-03-01,7.5,,,,,,yes,");
  assert.equal(lines[2], "2026-02-28,,,,,,,no,");
  assert.equal(lines.length, 3);
});

test("CSV quotes notes with commas, quotes or line breaks, and guards formula starts", () => {
  const cases: [string, string][] = [
    ["plain", "plain"],
    ["a,b", '"a,b"'],
    ['say "hi"', '"say ""hi"""'],
    ["line\nbreak", '"line\nbreak"'],
    ["+5", "'+5"],
    ["-3", "'-3"],
    ["@x", "'@x"],
  ];
  for (const [note, cell] of cases) {
    assert.ok(toCsv([day("2026-03-01", { note })]).endsWith(`,no,${cell}`), note);
  }
});

test("empty CSV is only the header", () => {
  assert.equal(toCsv([]), "date,sleep_hours,soreness_1_to_5,energy_1_to_5,stress_1_to_5,session_minutes,effort_1_to_10,pain,note");
});

test("day names are in British English with the weekday", () => {
  // 2026-03-01 is a Sunday.
  assert.match(dayName("2026-03-01"), /^Sun\b/);
  assert.match(longDayName("2026-03-01"), /^1 Mar 2026$/);
});
