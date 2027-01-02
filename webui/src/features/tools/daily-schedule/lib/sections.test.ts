// src/features/tools/daily-schedule/lib/sections.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeHabitData } from "./habits";
import { DEFAULT_SECTIONS, groupBySection, normalizeSections, sectionForTime } from "./sections";
import type { Habit } from "../types";

const base: Omit<Habit, "id" | "name" | "time" | "sectionId"> = {
  frequency: "daily",
  weekdays: [],
  timesPerWeek: 3,
  target: null,
  unit: "",
  color: "blue",
  createdAt: "2026-01-01T00:00:00.000Z",
  archivedAt: null,
};
const task = (id: string, time: string | null, sectionId: string | null): Habit => ({ ...base, id, name: id, time, sectionId });

test("a time of day picks its default section", () => {
  assert.equal(sectionForTime("07:30", DEFAULT_SECTIONS), "morning");
  assert.equal(sectionForTime("12:00", DEFAULT_SECTIONS), "afternoon");
  assert.equal(sectionForTime("16:59", DEFAULT_SECTIONS), "afternoon");
  assert.equal(sectionForTime("17:00", DEFAULT_SECTIONS), "evening");
  assert.equal(sectionForTime(null, DEFAULT_SECTIONS), null);
});

test("a time has no default section when that section was removed", () => {
  assert.equal(sectionForTime("07:30", DEFAULT_SECTIONS.slice(1)), null);
});

test("tasks are grouped in section order, empty sections are skipped, and Anytime comes last", () => {
  const sections = [{ id: "evening", name: "Evening" }, { id: "bedtime", name: "Bedtime" }, { id: "morning", name: "Morning" }];
  const groups = groupBySection(
    [task("a", "20:00", "evening"), task("b", null, null), task("c", "06:00", "morning"), task("d", "08:00", "gone"), task("e", "21:00", "evening")],
    sections,
  );
  assert.deepEqual(
    groups.map((group) => [group.name, group.habits.map((habit) => habit.id)]),
    [
      ["Evening", ["a", "e"]],
      ["Morning", ["c"]],
      ["Anytime", ["b", "d"]],
    ],
  );
});

test("normalising drops duplicate, blank and over-long sections, and keeps a custom one", () => {
  const sections = normalizeSections([
    { id: "x", name: "  Bedtime  " },
    { id: "x", name: "Again" },
    { id: "y", name: "   " },
    { id: "z" },
  ]);
  assert.deepEqual(sections, [{ id: "x", name: "Bedtime" }]);
});

test("older tasks with no section are placed by their time once, and a deleted section becomes Anytime", () => {
  const data = normalizeHabitData({
    sections: DEFAULT_SECTIONS,
    habits: [
      { id: "old-am", name: "Walk", time: "08:15", frequency: "daily" },
      { id: "old-any", name: "Stretch", time: null, frequency: "daily" },
      { id: "gone", name: "Gone section", time: "19:00", sectionId: "deleted-one", frequency: "daily" },
    ],
  });
  const section = Object.fromEntries(data.habits.map((habit) => [habit.id, habit.sectionId]));
  assert.deepEqual(section, { "old-am": "morning", "old-any": null, gone: null });
});

test("a section the user removed stays removed when the data is read again", () => {
  const data = normalizeHabitData({ sections: [], habits: [{ id: "a", name: "Walk", time: "08:00", sectionId: "morning", frequency: "daily" }] });
  assert.equal(data.habits[0].sectionId, null);
  assert.deepEqual(data.sections, []);
});
