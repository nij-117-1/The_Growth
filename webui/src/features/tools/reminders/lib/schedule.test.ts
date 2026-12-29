/**
 * Tests for reminder fire times: clock parsing, active windows, the three repeat rules, the
 * "nothing before created" rule, the catch-up limit, and the next-fire lookup.
 *
 * Dates are built with local-time constructors, so the results match in any time zone. Run from
 * webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/tools/reminders/lib/schedule.test.ts
 */
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import type { Reminder, ReminderUnit } from "../types";
import { formatClock, inWindow, nextOccurrence, occurrencesBetween, parseClock, stepMinutes } from "./schedule";

// Monday 2 March 2026 (local). Used as the day the reminder was made.
const MON = (hour = 0, minute = 0) => new Date(2026, 2, 2, hour, minute);

function reminder(overrides: Partial<Reminder> = {}): Reminder {
  return {
    id: "r1",
    name: "Stretch",
    every: 1,
    unit: "days",
    windowStart: "00:00",
    windowEnd: "00:00",
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    enabled: true,
    createdAt: MON().toISOString(),
    ...overrides,
  };
}

/** Local "HH:mm" for a fire time, so assertions read clearly. */
const hhmm = (date: Date) => `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;

describe("parseClock and formatClock", () => {
  const cases: [string, number | null][] = [
    ["00:00", 0],
    ["09:30", 570],
    ["23:59", 1439],
    [" 07:00 ", 420],
    ["24:00", null],
    ["12:60", null],
    ["9:5", null],
    ["0900", null],
    ["", null],
    ["ab:cd", null],
  ];
  for (const [input, expected] of cases) {
    test(`parseClock(${JSON.stringify(input)}) -> ${expected}`, () => {
      assert.equal(parseClock(input), expected);
    });
  }

  test("formatClock pads hours and minutes", () => {
    assert.equal(formatClock(0), "00:00");
    assert.equal(formatClock(570), "09:30");
    assert.equal(formatClock(1439), "23:59");
  });
});

describe("inWindow", () => {
  const cases: [string, number, number, number, boolean][] = [
    ["inside a day window", 600, 540, 1260, true],
    ["window start is included", 540, 540, 1260, true],
    ["window end is excluded", 1260, 540, 1260, false],
    ["before a day window", 300, 540, 1260, false],
    ["overnight window, late evening", 1380, 1320, 360, true],
    ["overnight window, early morning", 60, 1320, 360, true],
    ["overnight window, midday is outside", 720, 1320, 360, false],
    ["equal start and end means all day", 123, 0, 0, true],
  ];
  for (const [name, minute, start, end, expected] of cases) {
    test(name, () => assert.equal(inWindow(minute, start, end), expected));
  }
});

describe("stepMinutes", () => {
  const cases: [number, ReminderUnit, number][] = [
    [5, "minutes", 5],
    [2, "hours", 120],
    [3, "days", 4320],
  ];
  for (const [every, unit, expected] of cases) {
    test(`${every} ${unit} is ${expected} minutes`, () => assert.equal(stepMinutes(every, unit), expected));
  }
});

describe("occurrencesBetween: shorter than a day", () => {
  test("every 2 hours from 09:00 to 21:00 fires at 09:00 to 19:00, not at 21:00", () => {
    const r = reminder({ unit: "hours", every: 2, windowStart: "09:00", windowEnd: "21:00", weekdays: [1] });
    const due = occurrencesBetween(r, MON(8), MON(23, 59));
    assert.deepEqual(due.map(hhmm), ["09:00", "11:00", "13:00", "15:00", "17:00", "19:00"]);
  });

  test("a day that is not an allowed weekday fires nothing", () => {
    const r = reminder({ unit: "hours", every: 2, windowStart: "09:00", windowEnd: "21:00", weekdays: [0] });
    assert.deepEqual(occurrencesBetween(r, MON(8), MON(23, 59)), []);
  });

  test("every 30 minutes in a one-hour window fires twice", () => {
    const r = reminder({ unit: "minutes", every: 30, windowStart: "09:00", windowEnd: "10:00" });
    assert.deepEqual(occurrencesBetween(r, MON(), MON(23, 59)).map(hhmm), ["09:00", "09:30"]);
  });

  test("an overnight window (22:00 to 02:00) fires across midnight", () => {
    // The window opened on 1 March at 22:00, so its 01:00 fire on 2 March is still after creation.
    const r = reminder({ unit: "hours", every: 1, windowStart: "22:00", windowEnd: "02:00" });
    const due = occurrencesBetween(r, MON(), new Date(2026, 2, 3, 1, 30));
    assert.deepEqual(due.map(hhmm), ["01:00", "22:00", "23:00", "00:00", "01:00"]);
  });
});

describe("occurrencesBetween: whole days", () => {
  test("every day at window start, on Monday and Wednesday only", () => {
    const r = reminder({ every: 1, unit: "days", windowStart: "09:00", windowEnd: "21:00", weekdays: [1, 3] });
    const due = occurrencesBetween(r, MON(), new Date(2026, 2, 9, 0, 0));
    assert.deepEqual(
      due.map((d) => `${d.getDate()} ${hhmm(d)}`),
      ["2 09:00", "4 09:00"],
    );
  });

  test("every 2 days counts from the creation day", () => {
    const r = reminder({ every: 2, unit: "days", windowStart: "09:00", windowEnd: "21:00" });
    const due = occurrencesBetween(r, MON(), new Date(2026, 2, 6, 23, 0));
    assert.deepEqual(
      due.map((d) => d.getDate()),
      [2, 4, 6],
    );
  });

  test("a 24-hour step is treated as whole days", () => {
    const r = reminder({ every: 24, unit: "hours", windowStart: "09:00", windowEnd: "21:00" });
    const due = occurrencesBetween(r, MON(), new Date(2026, 2, 4, 23, 0));
    assert.deepEqual(due.map((d) => d.getDate()), [2, 3, 4]);
  });

  test("nothing fires before the reminder was created", () => {
    // Created at 10:00, so the 09:00 fire on the same day is in the past.
    const r = reminder({ every: 1, unit: "days", windowStart: "09:00", windowEnd: "21:00", createdAt: MON(10).toISOString() });
    assert.deepEqual(occurrencesBetween(r, new Date(2026, 1, 28), new Date(2026, 2, 2, 23, 0)), []);
  });

  test("only times after `after` and up to `upTo` are returned", () => {
    const r = reminder({ every: 1, unit: "days", windowStart: "09:00", windowEnd: "21:00" });
    const due = occurrencesBetween(r, new Date(2026, 2, 2, 9, 0), new Date(2026, 2, 3, 9, 0));
    assert.deepEqual(due.map((d) => d.getDate()), [3]);
  });
});

describe("occurrencesBetween: odd longer steps", () => {
  test("every 36 hours from creation, all day, counts from the first window start", () => {
    const r = reminder({ every: 36, unit: "hours" });
    const due = occurrencesBetween(r, MON(), new Date(2026, 2, 6, 0, 0));
    assert.deepEqual(due.map((d) => d.getTime()), [new Date(2026, 2, 3, 12, 0).getTime(), new Date(2026, 2, 5, 0, 0).getTime()]);
  });

  test("a 36-hour step skips times outside the window", () => {
    const r = reminder({ every: 36, unit: "hours", windowStart: "09:00", windowEnd: "21:00" });
    const due = occurrencesBetween(r, MON(), new Date(2026, 2, 8, 0, 0));
    for (const d of due) assert.ok(inWindow(d.getHours() * 60 + d.getMinutes(), 540, 1260), `${hhmm(d)} is outside 09:00-21:00`);
  });
});

describe("occurrencesBetween: invalid or off reminders fire nothing", () => {
  const cases: [string, Partial<Reminder>][] = [
    ["disabled", { enabled: false }],
    ["no weekdays", { weekdays: [] }],
    ["repeat below 1", { every: 0 }],
    ["bad window start", { windowStart: "9am" }],
    ["bad window end", { windowEnd: "25:00" }],
    ["bad created date", { createdAt: "not a date" }],
  ];
  for (const [name, overrides] of cases) {
    test(name, () => {
      const r = reminder({ every: 1, unit: "hours", windowStart: "09:00", windowEnd: "21:00", ...overrides });
      assert.deepEqual(occurrencesBetween(r, MON(), MON(23, 59)), []);
    });
  }

  test("an empty range (after equals upTo) returns nothing", () => {
    const r = reminder({ unit: "hours", every: 1, windowStart: "09:00", windowEnd: "21:00" });
    assert.deepEqual(occurrencesBetween(r, MON(12), MON(12)), []);
  });
});

describe("occurrencesBetween: catch-up limit", () => {
  test("a reminder missed for months reports at most the last 7 days", () => {
    const r = reminder({ unit: "hours", every: 1, windowStart: "09:00", windowEnd: "21:00", createdAt: new Date(2025, 0, 1).toISOString() });
    const upTo = new Date(2026, 2, 2, 23, 0);
    const due = occurrencesBetween(r, new Date(2025, 0, 1), upTo);
    assert.ok(due.length > 0);
    const oldest = Math.min(...due.map((d) => d.getTime()));
    assert.ok(oldest >= upTo.getTime() - 7 * 24 * 60 * 60_000, "oldest fire is older than 7 days");
  });
});

describe("nextOccurrence", () => {
  test("returns the next fire after now", () => {
    const r = reminder({ every: 1, unit: "days", windowStart: "09:00", windowEnd: "21:00" });
    const next = nextOccurrence(r, MON(10));
    assert.equal(next?.getTime(), new Date(2026, 2, 3, 9, 0).getTime());
  });

  test("returns the first 09:00 on a later weekday when today is not allowed", () => {
    const r = reminder({ every: 1, unit: "days", windowStart: "09:00", windowEnd: "21:00", weekdays: [3] });
    const next = nextOccurrence(r, MON(10));
    assert.equal(next?.getTime(), new Date(2026, 2, 4, 9, 0).getTime());
  });

  test("returns null for a disabled reminder", () => {
    assert.equal(nextOccurrence(reminder({ enabled: false, unit: "hours", every: 1 }), MON()), null);
  });
});
