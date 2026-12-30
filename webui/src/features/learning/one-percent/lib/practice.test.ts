// src/features/learning/one-percent/lib/practice.test.ts
// Run from webui/: node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/learning/one-percent/lib/practice.test.ts')"
import assert from "node:assert/strict";
import { test } from "node:test";
import { daysInLastWeek, isPlausibleToday, lastSevenDays, setPracticeDay, shiftDay } from "./practice";

test("the last seven days run oldest first, ending today, with the practised ones marked", () => {
  const week = lastSevenDays(["2026-12-24", "2026-12-30", "2026-11-01"], "2026-12-30");
  assert.equal(week.length, 7);
  assert.equal(week[0].day, "2026-12-24");
  assert.equal(week[6].day, "2026-12-30");
  assert.deepEqual(
    week.filter((d) => d.done).map((d) => d.day),
    ["2026-12-24", "2026-12-30"],
    "a day outside the window is not counted",
  );
});

test("ticking a practice day adds it once and unticking removes it", () => {
  const once = setPracticeDay(["2026-12-20"], "2026-12-27", true);
  assert.deepEqual(once, ["2026-12-20", "2026-12-27"]);
  assert.deepEqual(setPracticeDay(once, "2026-12-27", true), once, "ticking twice does not duplicate");
  assert.deepEqual(setPracticeDay(once, "2026-12-20", false), ["2026-12-27"]);
});

test("the week count covers the 7 days ending today and ignores older days", () => {
  const days = ["2026-12-20", "2026-12-21", "2026-12-27", "2026-12-01"];
  assert.equal(daysInLastWeek(days, "2026-12-27"), 2);
  assert.equal(shiftDay("2026-12-27", -6), "2026-12-21");
});

test("empty state: no practice yet counts as zero days", () => {
  assert.equal(daysInLastWeek([], "2026-12-27"), 0);
  assert.deepEqual(setPracticeDay([], "2026-12-27", false), []);
});

test("error path: an impossible or far-off date is rejected", () => {
  const serverNow = new Date("2026-12-27T12:00:00Z");
  assert.equal(isPlausibleToday("2026-12-27", serverNow), true);
  assert.equal(isPlausibleToday("2026-12-26", serverNow), true, "one day either side is allowed");
  assert.equal(isPlausibleToday("2026-02-30", serverNow), false, "not a real date");
  assert.equal(isPlausibleToday("not-a-date", serverNow), false);
  assert.equal(isPlausibleToday("2025-01-01", serverNow), false, "far in the past");
});

test("only the newest 400 practice days are kept", () => {
  const many = Array.from({ length: 401 }, (_, index) => shiftDay("2025-01-01", index));
  const capped = setPracticeDay(many, "2026-12-27", true);
  assert.equal(capped.length, 400);
  assert.equal(capped.includes(many[0]), false, "the oldest day is dropped");
});
