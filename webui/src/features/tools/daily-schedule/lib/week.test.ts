// src/features/tools/daily-schedule/lib/week.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Habit, HabitData } from "../types";
import { weekCells, weekRow, weekSummary } from "./week";

const TODAY = "2026-03-10";
const base: Omit<Habit, "id" | "name"> = {
  frequency: "daily",
  weekdays: [],
  timesPerWeek: 3,
  target: null,
  unit: "",
  color: "blue",
  time: null,
  sectionId: null,
  createdAt: "2026-03-01T12:00:00.000Z",
  archivedAt: null,
};
const habit = (id: string, overrides: Partial<Habit> = {}): Habit => ({ ...base, id, name: id, ...overrides });
const data = (habits: Habit[], completions: Record<string, string[]> = {}): HabitData => ({
  habits,
  completions,
  amounts: {},
  sections: [],
});
const states = (cells: { state: string }[]) => cells.map((cell) => cell.state);

test("past due days with no tick are missed, ticked days are done, today not yet ticked is pending", () => {
  const a = habit("a");
  const d = data([a], { "2026-03-06": ["a"], "2026-03-09": ["a"] });
  assert.deepEqual(states(weekCells(d, a, TODAY)), [
    "missed", "missed", "done", "missed", "missed", "done", "pending",
  ]);
});

test("days before the task existed are not tracked", () => {
  const a = habit("a", { createdAt: "2026-03-08T12:00:00.000Z" });
  assert.deepEqual(states(weekCells(data([a]), a, TODAY)), [
    "before", "before", "before", "before", "missed", "missed", "pending",
  ]);
});

test("a weekday task is off on days it is not due, and not counted as missed", () => {
  // 2026-03-04 is a Wednesday. Weekends are off, so Saturday and Sunday are not missed.
  const a = habit("a", { frequency: "weekdays", weekdays: [1, 2, 3, 4, 5] });
  assert.deepEqual(states(weekCells(data([a]), a, TODAY)), [
    "missed", "missed", "missed", "off", "off", "missed", "pending",
  ]);
});

test("a weekly task shows its ticked days as done and every other day as open", () => {
  const a = habit("a", { frequency: "perWeek", timesPerWeek: 3 });
  assert.deepEqual(states(weekCells(data([a], { "2026-03-09": ["a"] }), a, TODAY)), [
    "open", "open", "open", "open", "open", "done", "open",
  ]);
});

test("today does not count against the rate until it is over", () => {
  const a = habit("a");
  const d = data([a], { "2026-03-04": ["a"], "2026-03-05": ["a"], "2026-03-06": ["a"], "2026-03-07": ["a"], "2026-03-08": ["a"], "2026-03-09": ["a"] });
  const row = weekRow(d, a, TODAY);
  assert.equal(row.met, 6);
  assert.equal(row.total, 6);
  assert.equal(row.rate, 100);
  assert.equal(row.streak, 6);
});

test("the summary averages judged tasks, skips tasks with nothing judged yet, and lists the weakest below the line", () => {
  const strong = habit("strong");
  const weak = habit("weak");
  const brandNew = habit("new", { createdAt: "2026-03-10T12:00:00.000Z" });
  const d = data(
    [strong, weak, brandNew],
    {
      "2026-03-04": ["strong"], "2026-03-05": ["strong", "weak"], "2026-03-06": ["strong"],
      "2026-03-07": ["strong"], "2026-03-08": ["strong"], "2026-03-09": ["strong"],
    },
  );
  const rows = [strong, weak, brandNew].map((h) => weekRow(d, h, TODAY));
  const summary = weekSummary(rows);
  assert.equal(rows[2].rate, null);
  assert.equal(summary.percent, 59);
  assert.deepEqual(summary.behind.map((row) => row.habit.id), ["weak"]);
});
