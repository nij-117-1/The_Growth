import { test } from "node:test";
import assert from "node:assert/strict";
import { doneKeys, missedTwice, normalizeHabitData } from "./habits";

const habit = { id: "a", name: "Read", createdAt: "2026-03-01T12:00:00Z", frequency: "daily", weekdays: [], timesPerWeek: 3, target: null, unit: "", color: "blue", time: null };

test("cue, tiny version and reason are kept, and left out when empty", () => {
  const [kept] = normalizeHabitData({ habits: [{ ...habit, cue: " breakfast ", tiny: "", why: 3 }] }).habits;
  assert.equal(kept.cue, "breakfast");
  assert.equal("tiny" in kept, false);
  assert.equal("why" in kept, false);
});

test("done keys and two misses", () => {
  const data = normalizeHabitData({ habits: [habit], completions: { "2026-03-05": ["a"] } });
  assert.deepEqual([...doneKeys(data)], ["a:2026-03-05"]);
  assert.equal(missedTwice(data, data.habits[0], "2026-03-08"), true);
  assert.equal(missedTwice(data, data.habits[0], "2026-03-07"), false);
  assert.equal(missedTwice(data, data.habits[0], "2026-03-02"), false);
});
