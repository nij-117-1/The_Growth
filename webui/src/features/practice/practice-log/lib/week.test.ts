/**
 * Tests for the week strip helpers. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/practice-log/lib/week.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { weekDays, savedNoteText } from "./week";

test("weekDays starts on Monday and covers seven days", () => {
  // 2026-12-30 is a Wednesday, so the week runs Monday 28 Dec to Sunday 3 Jan.
  const days = weekDays([], "2026-12-30");
  assert.equal(days.length, 7);
  assert.equal(days[0].day, "2026-12-28");
  assert.equal(days[6].day, "2027-01-03");
});

test("weekDays adds up minutes per day, including several sessions on one day", () => {
  const days = weekDays(
    [
      { date: "2026-12-28", minutes: 30 },
      { date: "2026-12-28", minutes: 15 },
      { date: "2026-12-30", minutes: 45 },
      { date: "2026-12-20", minutes: 99 }, // last week: not counted
    ],
    "2026-12-30",
  );
  assert.deepEqual(
    days.map((d) => d.minutes),
    [45, 0, 45, 0, 0, 0, 0],
  );
});

test("weekDays marks today and future days", () => {
  const days = weekDays([], "2026-12-30");
  assert.equal(days.filter((d) => d.isToday).length, 1);
  assert.equal(days[2].isToday, true);
  assert.deepEqual(
    days.map((d) => d.isFuture),
    [false, false, false, true, true, true, true],
  );
});

test("savedNoteText includes the weekly target when one is set", () => {
  assert.equal(savedNoteText(25, 70, 180), "Saved 25 min. This week: 70 of 180 min.");
});

test("savedNoteText leaves out the target when none is set", () => {
  assert.equal(savedNoteText(25, 70, null), "Saved 25 min. This week: 70 min.");
});
