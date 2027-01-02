import { test } from "node:test";
import assert from "node:assert/strict";
import type { Habit, HabitData } from "../types";
import { isUpcoming, nextOpenTask } from "./next-task";

const base: Habit = { id: "a", name: "A", createdAt: "2026-03-01T12:00:00Z", frequency: "daily", weekdays: [], timesPerWeek: 3, target: null, unit: "", color: "blue", time: null, archivedAt: null };
const habit = (id: string, time: string | null): Habit => ({ ...base, id, name: id, time });
const empty: HabitData = { habits: [], completions: {}, amounts: {}, sections: [] };
const DAY = "2026-12-30";

test("picks the earliest open timed task, including one already past its time", () => {
  const list = [habit("late", "21:00"), habit("missed", "07:00"), habit("any", null)];
  assert.equal(nextOpenTask(list, empty, DAY)?.id, "missed");
});

test("skips tasks already done that day", () => {
  const data: HabitData = { ...empty, completions: { [DAY]: ["early"] } };
  const list = [habit("early", "07:00"), habit("next", "09:00")];
  assert.equal(nextOpenTask(list, data, DAY)?.id, "next");
});

test("falls back to an any-time task when no timed task is open", () => {
  const data: HabitData = { ...empty, completions: { [DAY]: ["timed"] } };
  const list = [habit("timed", "07:00"), habit("any", null)];
  assert.equal(nextOpenTask(list, data, DAY)?.id, "any");
});

test("counted tasks count as done only at their target", () => {
  const counted = { ...habit("water", "08:00"), target: 8, unit: "glasses" };
  const short: HabitData = { ...empty, amounts: { [DAY]: { water: 7 } } };
  const full: HabitData = { ...empty, amounts: { [DAY]: { water: 8 } } };
  assert.equal(nextOpenTask([counted], short, DAY)?.id, "water");
  assert.equal(nextOpenTask([counted], full, DAY), undefined);
});

test("returns undefined when nothing is open", () => {
  assert.equal(nextOpenTask([], empty, DAY), undefined);
  const data: HabitData = { ...empty, completions: { [DAY]: ["a"] } };
  assert.equal(nextOpenTask([habit("a", "07:00")], data, DAY), undefined);
});

test("isUpcoming compares HH:MM and ignores any-time tasks", () => {
  assert.equal(isUpcoming(habit("x", "09:00"), "08:59"), true);
  assert.equal(isUpcoming(habit("x", "09:00"), "09:00"), false);
  assert.equal(isUpcoming(habit("x", null), "08:00"), false);
});
