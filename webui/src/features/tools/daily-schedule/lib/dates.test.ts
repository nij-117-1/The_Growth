// src/features/tools/daily-schedule/lib/dates.test.ts
/** Tests for day-key helpers. Day keys are local calendar days, so these use local dates only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { dayRange, daysBetween, isDateKey, weekStartKey } from "./dates";

test("isDateKey accepts real calendar days and rejects everything else", () => {
  const valid = ["2026-12-28", "2028-02-29", "2026-01-01"];
  const invalid = ["", "2026-1-1", "28-12-2026", "2026-12-28T00:00", "2027-13-01", "2027-02-30", "2027-00-10", "2027-04-31", null, 20261228];
  for (const value of valid) assert.equal(isDateKey(value), true, String(value));
  for (const value of invalid) assert.equal(isDateKey(value), false, String(value));
});

test("dayRange is inclusive and empty when reversed", () => {
  assert.deepEqual(dayRange("2026-12-30", "2027-01-02"), ["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
  assert.deepEqual(dayRange("2026-12-28", "2026-12-28"), ["2026-12-28"]);
  assert.deepEqual(dayRange("2026-12-28", "2026-12-27"), []);
});

test("daysBetween is signed and crosses the year end", () => {
  assert.equal(daysBetween("2026-12-28", "2027-01-04"), 7);
  assert.equal(daysBetween("2027-01-04", "2026-12-28"), -7);
});

test("weekStartKey returns the Monday of the week, including on a Sunday", () => {
  assert.equal(weekStartKey("2026-12-28"), "2026-12-28"); // Monday
  assert.equal(weekStartKey("2027-01-03"), "2026-12-28"); // Sunday ends the week
});
