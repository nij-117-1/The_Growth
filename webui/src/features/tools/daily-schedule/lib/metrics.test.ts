// src/features/tools/daily-schedule/lib/metrics.test.ts
/** Tests for habit streaks, rates and heatmap rules. Fixed "today" (Mon 28 Dec 2026); no clock. */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Habit, HabitData } from "../types";
import { normalizeHabitData } from "./habits";
import {
  completionRate,
  currentStreak,
  daysSince,
  dayScore,
  heatmap,
  longestStreak,
  overviewMetrics,
  perfectDayStreaks,
  weekdayAverages,
} from "./metrics";

const TODAY = "2026-12-28";

/** A habit created at local noon on the given day, so its creation day is stable in any time zone. */
function habit(id: string, patch: Partial<Habit> = {}): Habit {
  return {
    id,
    name: id,
    createdAt: new Date(2026, 11, 1, 12).toISOString(),
    frequency: "daily",
    weekdays: [],
    timesPerWeek: 3,
    target: null,
    unit: "",
    color: "blue",
    time: null,
    archivedAt: null,
    ...patch,
  };
}

/** Yes/no ticks for the habit on each listed day. */
function ticks(id: string, days: string[]): Record<string, string[]> {
  return Object.fromEntries(days.map((day) => [day, [id]]));
}

/** Merges tick maps for several habits, keeping every habit's ticks on a shared day. */
function mergeTicks(...maps: Record<string, string[]>[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const map of maps) for (const [day, ids] of Object.entries(map)) out[day] = [...(out[day] ?? []), ...ids];
  return out;
}

function data(habits: Habit[], completions: Record<string, string[]> = {}, amounts: HabitData["amounts"] = {}): HabitData {
  return normalizeHabitData({ habits, completions, amounts });
}

function days(from: string, count: number): string[] {
  const out: string[] = [];
  const [y, m, d] = from.split("-").map(Number);
  for (let i = 0; i < count; i += 1) {
    const date = new Date(y, m - 1, d + i);
    out.push(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`);
  }
  return out;
}

test("an unfinished today does not break a daily streak", () => {
  const read = habit("read");
  const d = data([read], ticks("read", days("2026-12-22", 6))); // 22 to 27 Dec ticked, 28 Dec open
  assert.equal(currentStreak(d, read, TODAY), 6);
});

test("a missed day ends the current streak", () => {
  const read = habit("read");
  const d = data([read], ticks("read", ["2026-12-22", "2026-12-23", "2026-12-25", "2026-12-26", "2026-12-27"]));
  // 25, 26, 27 are ticked after the 24 Dec miss, so the run is 3.
  assert.equal(currentStreak(d, read, TODAY), 3);
});

test("longest streak counts the best run since creation", () => {
  const read = habit("read");
  const d = data([read], ticks("read", [...days("2026-12-05", 4), ...days("2026-12-10", 2)]));
  assert.equal(longestStreak(d, read, TODAY), 4);
  assert.equal(currentStreak(d, read, TODAY), 0);
});

test("a habit with no ticks has no streak and no rate yet", () => {
  const empty = habit("empty", { createdAt: new Date(2026, 11, 27, 12).toISOString() });
  const d = data([empty]);
  assert.equal(currentStreak(d, empty, TODAY), 0);
  assert.equal(longestStreak(d, empty, TODAY), 0);
});

test("completion rate ignores days before the habit existed and the open today", () => {
  const read = habit("read", { createdAt: new Date(2026, 11, 26, 12).toISOString() });
  // Created 26 Dec: judged days are 26, 27 (both ticked) and 28 is open. 100%.
  const d = data([read], ticks("read", ["2026-12-26", "2026-12-27"]));
  assert.equal(completionRate(d, read, TODAY, 30), 100);
});

test("completion rate is null when a habit has nothing to judge yet", () => {
  const future = habit("future", { createdAt: new Date(2026, 11, 28, 12).toISOString() });
  assert.equal(completionRate(data([future]), future, TODAY, 7), null);
});

test("completion rate is a rounded share of judged days", () => {
  const read = habit("read", { createdAt: new Date(2026, 11, 1, 12).toISOString() });
  // Last 4 days: 25 ticked, 26 missed, 27 ticked, 28 open. Judged: 25, 26, 27 = 2 of 3.
  const d = data([read], ticks("read", ["2026-12-25", "2026-12-27"]));
  assert.equal(completionRate(d, read, TODAY, 4), 67);
});

test("a weekdays habit is only judged on its chosen days", () => {
  // Mondays and Wednesdays only. 28 Dec is a Monday (open today). 21 Dec and 23 Dec were ticked.
  const gym = habit("gym", { frequency: "weekdays", weekdays: [1, 3] });
  const d = data([gym], ticks("gym", ["2026-12-21", "2026-12-23"]));
  assert.equal(currentStreak(d, gym, TODAY), 2);
  // Last 7 days (22 to 28 Dec): only Wed 23 is judged, the open Mon 28 is not.
  assert.equal(completionRate(d, gym, TODAY, 7), 100);
});

test("a counted habit is done only when the amount reaches the target", () => {
  const water = habit("water", { target: 8, unit: "glasses" });
  const d = data([water], {}, { "2026-12-26": { water: 7 }, "2026-12-27": { water: 8 } });
  const scores = [dayScore(d, [water], "2026-12-26"), dayScore(d, [water], "2026-12-27")];
  assert.deepEqual(scores, [
    { done: 0, scheduled: 1 },
    { done: 1, scheduled: 1 },
  ]);
  assert.equal(longestStreak(d, water, "2026-12-27"), 1);
});

test("a perWeek habit is judged per Monday-to-Sunday week", () => {
  // timesPerWeek 3. Week of 14 Dec: 3 ticks, met. Week of 21 Dec: 3 ticks, met. Week of 28 Dec: open.
  const gym = habit("gym", { frequency: "perWeek", timesPerWeek: 3 });
  const d = data([gym], ticks("gym", ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-21", "2026-12-22", "2026-12-23"]));
  assert.equal(currentStreak(d, gym, TODAY), 2);
});

test("a perWeek week that is not met breaks the streak", () => {
  // Week of 14 Dec has only 2 of 3 ticks, so it is not met.
  const gym = habit("gym", { frequency: "perWeek", timesPerWeek: 3 });
  const d = data([gym], ticks("gym", ["2026-12-14", "2026-12-15", "2026-12-21", "2026-12-22", "2026-12-23"]));
  assert.equal(currentStreak(d, gym, TODAY), 1);
});

test("perfect-day streak: an open today keeps the run, a missed day resets it", () => {
  const a = habit("a");
  const b = habit("b");
  const ticked = [...days("2026-12-20", 7)]; // 20 to 26 Dec
  const d = data([a, b], mergeTicks(ticks("a", ticked), ticks("b", ticked), { "2026-12-27": ["a"] })); // b missed on 27 Dec
  const streaks = perfectDayStreaks(d, [a, b], TODAY);
  assert.equal(streaks.current, 0);
  assert.equal(streaks.longest, 7);
});

test("perfect-day streak continues through an open today", () => {
  const a = habit("a");
  const d = data([a], ticks("a", days("2026-12-25", 3))); // 25, 26, 27 done; 28 open
  assert.deepEqual(perfectDayStreaks(d, [a], TODAY), { current: 3, longest: 3 });
});

test("day score skips weekly habits and habits created after that day", () => {
  const daily = habit("daily");
  const weekly = habit("weekly", { frequency: "perWeek" });
  const later = habit("later", { createdAt: new Date(2026, 11, 27, 12).toISOString() });
  const d = data([daily, weekly, later], ticks("daily", ["2026-12-20"]));
  assert.deepEqual(dayScore(d, [daily, weekly, later], "2026-12-20"), { done: 1, scheduled: 1 });
  // On 26 Dec the daily habit is missed and counts; the habit created on 27 Dec does not exist yet.
  assert.deepEqual(dayScore(d, [daily, weekly, later], "2026-12-26"), { done: 0, scheduled: 1 });
});

test("heatmap has one cell per day and null ratio on days with nothing due", () => {
  const tue = habit("tue", { frequency: "weekdays", weekdays: [2] });
  const map = heatmap(data([tue]), [tue], TODAY, 14);
  assert.equal(map.length, 14);
  assert.equal(map[map.length - 1].day, TODAY);
  const tuesday = map.find((cell) => cell.day === "2026-12-29") ?? map.find((cell) => cell.day === "2026-12-22");
  assert.ok(tuesday);
  assert.equal(tuesday.ratio, 0);
  assert.equal(map.find((cell) => cell.day === "2026-12-28")?.ratio, null);
});

test("weekday averages are null on weekdays nothing is due", () => {
  const monday = habit("monday", { frequency: "weekdays", weekdays: [1] });
  const result = weekdayAverages(data([monday]), [monday], TODAY, 90);
  assert.equal(result.length, 7);
  assert.equal(result[1].short, "Mon");
  assert.equal(result[1].percent, 0); // due every Monday, none ticked
  assert.equal(result[2].percent, null); // Tuesday: nothing due
});

test("overview leaves out archived habits and reads today's progress", () => {
  const read = habit("read");
  const old = habit("old", { archivedAt: new Date(2026, 11, 2).toISOString() });
  const d = data([read, old], mergeTicks(ticks("read", ["2026-12-28"]), ticks("old", ["2026-12-28"])));
  const overview = overviewMetrics(d, [read, old], TODAY);
  assert.equal(overview.habits.length, 1);
  assert.equal(overview.habits[0].id, "read");
  assert.equal(overview.todayDone, 1);
  assert.equal(overview.todayDue, 1);
});

test("overview of an empty tracker gives empty rates, not zeros", () => {
  const overview = overviewMetrics(data([]), [], TODAY);
  assert.equal(overview.rate7, null);
  assert.equal(overview.rate30, null);
  assert.equal(overview.bestWeekday, null);
  assert.equal(overview.habits.length, 0);
  assert.equal(overview.todayDue, 0);
});

test("daysSince counts whole days and is 0 for a bad date", () => {
  assert.equal(daysSince(new Date(2026, 11, 20, 12).toISOString(), TODAY), 8);
  assert.equal(daysSince("not a date", TODAY), 0);
  assert.equal(daysSince(new Date(2026, 11, 30, 12).toISOString(), TODAY), 0);
});
