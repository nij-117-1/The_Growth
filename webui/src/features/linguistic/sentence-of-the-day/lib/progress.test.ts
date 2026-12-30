import { test } from "node:test";
import assert from "node:assert/strict";
import { practiceWeek, recentDates } from "./progress";

test("recentDates: returns seven calendar days ending on today, oldest first", () => {
  assert.deepEqual(recentDates("2026-12-30"), [
    "2026-12-24",
    "2026-12-25",
    "2026-12-26",
    "2026-12-27",
    "2026-12-28",
    "2026-12-29",
    "2026-12-30",
  ]);
});

test("recentDates: crosses month and year boundaries", () => {
  assert.deepEqual(recentDates("2027-01-02"), [
    "2026-12-27",
    "2026-12-28",
    "2026-12-29",
    "2026-12-30",
    "2026-12-31",
    "2027-01-01",
    "2027-01-02",
  ]);
});

test("recentDates: an invalid today gives no days", () => {
  assert.deepEqual(recentDates(""), []);
  assert.deepEqual(recentDates("30/12/2026"), []);
});

test("practiceWeek: no history means no day is seen or practised", () => {
  const week = practiceWeek([], "2026-12-30");
  assert.equal(week.days.length, 7);
  assert.equal(week.practisedCount, 0);
  assert.ok(week.days.every((day) => !day.seen && !day.practised));
});

test("practiceWeek: marks seen days and practised days separately", () => {
  const week = practiceWeek(
    [
      { date: "2026-12-30", practised_on: "2026-12-30" },
      { date: "2026-12-28", practised_on: "" },
    ],
    "2026-12-30"
  );
  const byDate = Object.fromEntries(week.days.map((day) => [day.date, day]));
  assert.deepEqual(byDate["2026-12-30"], { date: "2026-12-30", seen: true, practised: true });
  assert.deepEqual(byDate["2026-12-28"], { date: "2026-12-28", seen: true, practised: false });
  assert.deepEqual(byDate["2026-12-29"], { date: "2026-12-29", seen: false, practised: false });
  assert.equal(week.practisedCount, 1);
});

test("practiceWeek: two sentences on one day count that day once", () => {
  const week = practiceWeek(
    [
      { date: "2026-12-30", practised_on: "2026-12-30" },
      { date: "2026-12-30", practised_on: "2026-12-30" },
    ],
    "2026-12-30"
  );
  assert.equal(week.practisedCount, 1);
});

test("practiceWeek: entries outside the last seven days do not count", () => {
  const week = practiceWeek(
    [
      { date: "2026-12-01", practised_on: "2026-12-01" },
      { date: "2026-12-23", practised_on: "2026-12-23" },
    ],
    "2026-12-30"
  );
  assert.equal(week.practisedCount, 0);
  assert.ok(week.days.every((day) => !day.seen));
});

test("practiceWeek: an invalid today gives an empty week", () => {
  assert.deepEqual(practiceWeek([{ date: "2026-12-30", practised_on: "2026-12-30" }], ""), {
    days: [],
    practisedCount: 0,
  });
});
