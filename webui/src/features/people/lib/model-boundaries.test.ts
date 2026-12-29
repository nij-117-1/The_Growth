import test from "node:test";
import assert from "node:assert/strict";
import { addDays, habitCounts, habitsOf, HABITS, isDue, mergeById, MAX_ITEMS, type Plan, type SavedTalk } from "./model";

test("addDays rolls over months, years and leap days", () => {
  const cases: [string, number, string][] = [
    ["2026-01-31", 1, "2026-02-01"],
    ["2026-02-28", 1, "2026-03-01"],
    ["2028-02-28", 1, "2028-02-29"],
    ["2026-12-31", 1, "2027-01-01"],
    ["2026-03-01", -1, "2026-02-28"],
    ["2026-03-01", 0, "2026-03-01"],
  ];
  for (const [start, days, expected] of cases) assert.equal(addDays(start, days), expected, `${start} + ${days}`);
});

test("a plan is due on its follow-up day and never once it is done", () => {
  const base = { followUpDay: "2026-03-10", doneDay: null } as Plan;
  const cases: [string, boolean][] = [
    ["2026-03-09", false],
    ["2026-03-10", true],
    ["2026-03-11", true],
  ];
  for (const [today, expected] of cases) assert.equal(isDue(base, today), expected, today);
  assert.equal(isDue({ ...base, doneDay: "2026-03-10" }, "2026-03-11"), false);
});

test("habit counts look only at the latest talks", () => {
  const yes = { habits: { asked: true, noBlame: true, named: true } } as SavedTalk;
  const no = { habits: { asked: false, noBlame: false, named: false } } as SavedTalk;
  const talks = [yes, yes, no, no, no, no, yes];
  const counts = habitCounts(talks, 5);
  assert.deepEqual(counts.map((c) => [c.count, c.of]), HABITS.map(() => [2, 5]));
  assert.deepEqual(habitCounts([], 5).map((c) => [c.count, c.of]), HABITS.map(() => [0, 0]));
});

test("habit clues accept curly apostrophes and ignore plain sentences", () => {
  assert.equal(habitsOf(["I’m tired"]).named, true);
  assert.equal(habitsOf(["It was fine"]).named, false);
  assert.equal(habitsOf(["You always do this"]).noBlame, false);
  assert.equal(habitsOf(["You sometimes do this"]).noBlame, true);
  assert.equal(habitsOf([]).asked, false);
});

test("a merged history is capped at MAX_ITEMS", () => {
  const make = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `i${i}`, at: `2026-01-${String(i + 1).padStart(2, "0")}` }));
  const merged = mergeById(make(30), make(MAX_ITEMS), (i) => i.at);
  assert.equal(merged.length, MAX_ITEMS);
  assert.equal(merged[0].at, `2026-01-${MAX_ITEMS}`);
});
