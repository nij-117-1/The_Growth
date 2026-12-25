import assert from "node:assert/strict";
import { test } from "node:test";
import { calendarEvents, toCalendar } from "../../tools/reminders/lib/calendar";
import { emptyDoc, nextAction, normalizeBody, placement, sleepHours, sleepTrend } from "./body";

test("sleep hours cross midnight", () => {
  assert.equal(sleepHours({ bed: "22:30", wake: "06:30" }), 8);
  assert.equal(sleepHours({ bed: "00:15", wake: "06:00" }), 5.75);
});

test("bedtimes either side of midnight are close", () => {
  const nights = [
    { date: "2026-12-24", bed: "23:30", wake: "07:00", quality: null },
    { date: "2026-12-25", bed: "00:30", wake: "07:00", quality: null },
  ];
  const week = sleepTrend(nights, "2026-12-25")[3];
  assert.equal(week.spread, 60);
  assert.equal(week.average, 7);
});

test("today's action follows the check-in, then the start check", () => {
  assert.equal(nextAction(emptyDoc(), "2026-12-25", "rest").title, "Rest today");
  assert.match(nextAction(emptyDoc(), "2026-12-25", "normal").title, /start check/);
});

test("placement and damaged data", () => {
  assert.equal(placement({ pushups: 0, walk: 5 }).length, 2);
  assert.deepEqual(normalizeBody({ moves: [{ id: 1 }], nights: "x" }), emptyDoc());
});

test("calendar events", () => {
  const base = { every: 1, unit: "days" as const, windowStart: "21:00", windowEnd: "21:00", weekdays: [1, 2] };
  assert.equal(calendarEvents(base)?.[0].rule, "FREQ=WEEKLY;BYDAY=MO,TU");
  assert.equal(calendarEvents({ ...base, every: 2 }), null);
  assert.equal(calendarEvents({ ...base, every: 2, unit: "hours", windowStart: "09:00", windowEnd: "13:00" })?.length, 2);
  assert.equal(calendarEvents({ ...base, every: 5, unit: "minutes" }), null);
  // 25 December 2026 is a Friday, so the first Monday is the 28th.
  const file = toCalendar("Bed, now", calendarEvents(base)!, new Date(2026, 11, 25), "x");
  assert.match(file, /DTSTART:20261228T210000/);
  assert.match(file, /SUMMARY:Bed\\, now/);
});
