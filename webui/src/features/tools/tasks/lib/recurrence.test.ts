// src/features/tools/tasks/lib/recurrence.test.ts
/** Tests for repeating-task dates. All dates are fixed; no clock is read. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { nextDueDate, nextOccurrenceAfter, shiftReminder } from "./recurrence";

test("nextDueDate moves a date by the rule's step", () => {
  const cases: [string, "daily" | "weekly" | "monthly" | "yearly", string][] = [
    ["2026-12-28", "daily", "2026-12-29"],
    ["2026-12-28", "weekly", "2027-01-04"],
    ["2026-12-15", "monthly", "2027-01-15"],
    ["2026-06-10", "yearly", "2027-06-10"],
  ];
  for (const [from, rule, expected] of cases) {
    assert.equal(nextDueDate(from, rule), expected, `${from} ${rule}`);
  }
});

test("monthly and yearly clamp to the last day of a shorter month", () => {
  assert.equal(nextDueDate("2027-01-31", "monthly"), "2027-02-28");
  assert.equal(nextDueDate("2028-01-31", "monthly"), "2028-02-29");
  assert.equal(nextDueDate("2028-02-29", "yearly"), "2029-02-28");
});

test("nextOccurrenceAfter skips past an overdue repeating task", () => {
  assert.equal(nextOccurrenceAfter("2026-12-01", "daily", "2026-12-28"), "2026-12-29");
  assert.equal(nextOccurrenceAfter("2026-12-01", "weekly", "2026-12-28"), "2026-12-29");
  assert.equal(nextOccurrenceAfter("2026-11-01", "monthly", "2026-12-28"), "2027-01-01");
});

test("nextOccurrenceAfter never returns today or an earlier day", () => {
  // Due today: the next one is strictly after today.
  assert.equal(nextOccurrenceAfter("2026-12-28", "daily", "2026-12-28"), "2026-12-29");
  // Due in the future: the first step is kept.
  assert.equal(nextOccurrenceAfter("2027-02-10", "weekly", "2026-12-28"), "2027-02-17");
});

test("shiftReminder keeps the time of day and moves by the due-date change", () => {
  const reminder = new Date(2026, 11, 20, 9, 30).toISOString();
  const shifted = shiftReminder(reminder, "2026-12-20", "2026-12-23");
  assert.equal(shifted, new Date(2026, 11, 23, 9, 30).toISOString());
});

test("shiftReminder can move a reminder backwards", () => {
  const reminder = new Date(2027, 0, 2, 18, 0).toISOString();
  const shifted = shiftReminder(reminder, "2027-01-02", "2026-12-28");
  assert.equal(shifted, new Date(2026, 11, 28, 18, 0).toISOString());
});
