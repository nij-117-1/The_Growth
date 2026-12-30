// src/features/growth/lib/week-strip.test.ts
/**
 * Tests for the This week strip's pure rules. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/growth/lib/week-strip.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildWeekStrip, countBy, describeParts, distinctDays, type WeekInput } from "./week-strip";

const DAYS = ["2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30"];

const empty: WeekInput = { days: DAYS, habits: {}, tasks: {}, practice: {} };

test("countBy counts repeated keys and distinctDays keeps one per day", () => {
  assert.deepEqual(countBy(["2026-12-24", "2026-12-24", "2026-12-25"]), { "2026-12-24": 2, "2026-12-25": 1 });
  assert.deepEqual(distinctDays(["2026-12-24", "2026-12-24"]), { "2026-12-24": 1 });
});

test("an empty week has no active days and no total", () => {
  const strip = buildWeekStrip(empty);
  assert.equal(strip.total, 0);
  assert.equal(strip.activeDays, 0);
  assert.equal(strip.days.length, 7);
  assert.deepEqual(strip.unreadable, []);
});

test("each day lists the sources that finished something, in a fixed order", () => {
  const strip = buildWeekStrip({
    days: DAYS,
    habits: { "2026-12-30": 2 },
    tasks: { "2026-12-30": 1, "2026-12-29": 3 },
    practice: { "2026-12-30": 1 },
  });
  const today = strip.days[6];
  assert.equal(today.day, "2026-12-30");
  assert.equal(today.total, 4);
  assert.deepEqual(today.parts, [
    { label: "habits", count: 2 },
    { label: "tasks", count: 1 },
    { label: "practice", count: 1 },
  ]);
  assert.equal(strip.total, 7);
  assert.equal(strip.activeDays, 2);
});

test("an unreadable source is named and left out instead of counted as zero", () => {
  const strip = buildWeekStrip({ ...empty, tasks: null, habits: { "2026-12-30": 1 } });
  assert.deepEqual(strip.unreadable, ["tasks"]);
  assert.equal(strip.total, 1);
  assert.ok(strip.days.every((day) => day.parts.every((part) => part.label !== "tasks")));
});

test("days outside the seven given are ignored", () => {
  const strip = buildWeekStrip({ ...empty, habits: { "2026-12-01": 9 } });
  assert.equal(strip.total, 0);
});

test("describeParts reads plainly, singular and plural", () => {
  assert.equal(describeParts([]), "");
  assert.equal(describeParts([{ label: "habits", count: 1 }]), "1 habit");
  assert.equal(
    describeParts([
      { label: "habits", count: 2 },
      { label: "tasks", count: 1 },
      { label: "practice", count: 1 },
    ]),
    "2 habits, 1 task, practice",
  );
});
