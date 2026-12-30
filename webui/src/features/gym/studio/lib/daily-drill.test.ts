import { test } from "node:test";
import assert from "node:assert/strict";
import { drillForDay } from "./daily-drill";

const DRILLS = ["one", "two", "three", "four", "five"];

test("the same day always gives the same drill", () => {
  assert.equal(drillForDay(DRILLS, "2026-12-30"), drillForDay(DRILLS, "2026-12-30"));
});

test("the next day gives the next drill, and the list wraps round", () => {
  const first = DRILLS.indexOf(drillForDay(DRILLS, "2026-12-30") ?? "");
  assert.equal(drillForDay(DRILLS, "2026-12-31"), DRILLS[(first + 1) % DRILLS.length]);
  for (let day = 1; day <= 10; day++) {
    const key = `2026-12-${String(day).padStart(2, "0")}`;
    assert.ok(DRILLS.includes(drillForDay(DRILLS, key) ?? ""), key);
  }
});

test("five days in a row use all five drills once", () => {
  const seen = new Set<string | null>();
  for (let day = 1; day <= 5; day++) seen.add(drillForDay(DRILLS, `2027-01-0${day}`));
  assert.equal(seen.size, 5);
});

test("the days before 1970 still pick a drill", () => {
  assert.ok(DRILLS.includes(drillForDay(DRILLS, "1960-06-15") ?? ""));
});

test("an unreadable day falls back to the first drill", () => {
  assert.equal(drillForDay(DRILLS, "not-a-day"), "one");
  assert.equal(drillForDay(DRILLS, ""), "one");
});

test("no drills gives null", () => {
  assert.equal(drillForDay([], "2026-12-30"), null);
});
