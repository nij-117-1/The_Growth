import assert from "node:assert/strict";
import { test } from "node:test";
import { sleepHours, sleepNeed, sleepTrend } from "./body";

const TODAY = "2026-12-25";

test("sleep hours are rounded to the nearest quarter hour", () => {
  const cases: [string, string, number][] = [
    ["23:00", "06:10", 7.25],
    ["23:00", "06:07", 7],
    ["23:00", "06:08", 7.25],
    ["22:30", "22:30", 0],
    ["12:00", "11:59", 24],
  ];
  for (const [bed, wake, hours] of cases) {
    assert.equal(sleepHours({ bed, wake }), hours, `${bed} to ${wake}`);
  }
});

test("the sleep need is 7 hours for adults and 8 for teenagers", () => {
  assert.equal(sleepNeed("adult"), 7);
  assert.equal(sleepNeed("teen"), 8);
});

test("empty state: no nights gives four empty weeks", () => {
  const weeks = sleepTrend([], TODAY);
  assert.deepEqual(
    weeks.map((week) => week.label),
    ["3 weeks ago", "2 weeks ago", "Last week", "This week"],
  );
  assert.ok(weeks.every((week) => week.nights === 0 && week.average === null && week.spread === null));
});

test("week boundaries: 6 days ago is this week, 7 days ago is last week, 28 days ago is not shown", () => {
  const night = (date: string) => ({ date, bed: "22:30", wake: "06:30", quality: null });
  const weeks = sleepTrend([night("2026-12-25"), night("2026-12-19"), night("2026-12-18"), night("2025-12-01")], TODAY);
  assert.equal(weeks[3].nights, 2, "today and 6 days ago");
  assert.equal(weeks[2].nights, 1, "7 days ago");
  assert.equal(weeks[0].nights, 0, "28 days ago and older");
});

test("a night dated after today is not counted in any week", () => {
  const weeks = sleepTrend([{ date: "2026-12-26", bed: "22:30", wake: "06:30", quality: null }], TODAY);
  assert.ok(weeks.every((week) => week.nights === 0));
});

test("weekly average is rounded to one decimal", () => {
  const nights = [
    { date: "2026-12-24", bed: "23:00", wake: "06:10", quality: null },
    { date: "2026-12-23", bed: "23:00", wake: "06:00", quality: null },
  ];
  const week = sleepTrend(nights, TODAY)[3];
  assert.equal(week.average, 7.1);
  assert.equal(week.spread, 0);
});

test("bedtime spread is empty with one night and measured with two", () => {
  const one = sleepTrend([{ date: "2026-12-24", bed: "22:00", wake: "06:00", quality: null }], TODAY)[3];
  assert.equal(one.spread, null);
  const two = sleepTrend(
    [
      { date: "2026-12-24", bed: "22:00", wake: "06:00", quality: null },
      { date: "2026-12-23", bed: "02:00", wake: "08:00", quality: null },
    ],
    TODAY,
  )[3];
  assert.equal(two.spread, 240);
});
