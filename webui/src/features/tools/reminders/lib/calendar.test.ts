// src/features/tools/reminders/lib/calendar.test.ts
/** Tests for turning a reminder into calendar rules (.ics). Pure: fixed dates, no clock. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { calendarEvents, MAX_DAILY_EVENTS, toCalendar } from "./calendar";

type Repeat = Parameters<typeof calendarEvents>[0];

const base: Repeat = {
  every: 2,
  unit: "hours",
  windowStart: "09:00",
  windowEnd: "21:00",
  weekdays: [1, 2, 3, 4, 5],
};

test("a short repeat becomes one daily event per step inside the window", () => {
  const events = calendarEvents(base);
  assert.ok(events);
  assert.deepEqual(
    events.map((event) => event.minute),
    [540, 660, 780, 900, 1020, 1140], // 09:00 to 19:00; the 21:00 end is not included
  );
  assert.equal(events[0].rule, "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR");
  assert.deepEqual(events[0].weekdays, [1, 2, 3, 4, 5]);
});

test("every one day on chosen days is a single weekly rule", () => {
  const events = calendarEvents({ ...base, every: 1, unit: "days", weekdays: [1, 3] });
  assert.deepEqual(events, [{ minute: 540, rule: "FREQ=WEEKLY;BYDAY=MO,WE", weekdays: [1, 3] }]);
});

test("every two days is a daily interval only when every day is chosen", () => {
  const all = calendarEvents({ ...base, every: 2, unit: "days", weekdays: [0, 1, 2, 3, 4, 5, 6] });
  assert.deepEqual(all, [{ minute: 540, rule: "FREQ=DAILY;INTERVAL=2", weekdays: [0, 1, 2, 3, 4, 5, 6] }]);
  assert.equal(calendarEvents({ ...base, every: 2, unit: "days", weekdays: [1, 2] }), null);
});

test("repeats that cannot be written as a simple rule return null", () => {
  const cases: Partial<Repeat>[] = [
    { windowStart: "9am" },
    { windowEnd: "25:00" },
    { every: 0 },
    { weekdays: [] },
    { every: 25, unit: "hours" }, // longer than a day, not a whole number of days
    { every: 1, unit: "minutes" }, // 720 alarms a day: too many for a calendar
  ];
  for (const patch of cases) {
    assert.equal(calendarEvents({ ...base, ...patch }), null, JSON.stringify(patch));
  }
});

test("the daily alarm limit is enforced at the boundary", () => {
  const atLimit = calendarEvents({ ...base, every: 30, unit: "minutes" });
  assert.equal(atLimit?.length, MAX_DAILY_EVENTS);
  assert.equal(calendarEvents({ ...base, every: 29, unit: "minutes" }), null);
});

test("a window that crosses midnight moves late events to the next weekday", () => {
  const events = calendarEvents({ ...base, every: 6, unit: "hours", windowStart: "18:00", windowEnd: "06:00", weekdays: [1] });
  assert.deepEqual(events, [
    { minute: 1080, rule: "FREQ=WEEKLY;BYDAY=MO", weekdays: [1] },
    { minute: 0, rule: "FREQ=WEEKLY;BYDAY=TU", weekdays: [2] },
  ]);
});

test("a window that starts and ends at the same time covers the whole day", () => {
  const events = calendarEvents({ ...base, every: 12, unit: "hours", windowStart: "00:00", windowEnd: "00:00" });
  assert.deepEqual(
    events?.map((event) => event.minute),
    [0, 720],
  );
});

test("toCalendar writes floating local times, escapes text and starts on a matching weekday", () => {
  const from = new Date(2026, 11, 28, 10, 0); // Monday
  const ics = toCalendar("Water, plants; and\\ more", [{ minute: 540, rule: "FREQ=WEEKLY;BYDAY=WE", weekdays: [3] }], from, "rem-1");
  const lines = ics.split("\r\n");
  assert.equal(lines[0], "BEGIN:VCALENDAR");
  assert.equal(lines[lines.length - 2], "END:VCALENDAR");
  assert.ok(lines.includes("DTSTART:20261230T090000"), "first Wednesday on or after the start day");
  assert.ok(lines.includes("RRULE:FREQ=WEEKLY;BYDAY=WE"));
  assert.ok(lines.includes("UID:rem-1-0@growth"));
  assert.ok(lines.includes("SUMMARY:Water\\, plants\\; and\\\\ more"));
  assert.ok(lines.includes("TRIGGER:PT0M"));
});

test("toCalendar writes one event per rule", () => {
  const ics = toCalendar(
    "Stretch",
    [
      { minute: 540, rule: "FREQ=WEEKLY;BYDAY=MO", weekdays: [1] },
      { minute: 600, rule: "FREQ=WEEKLY;BYDAY=MO", weekdays: [1] },
    ],
    new Date(2026, 11, 28, 10, 0),
    "u",
  );
  assert.equal(ics.split("BEGIN:VEVENT").length - 1, 2);
});
