import { DEFAULT_SECTIONS } from "./sections";
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Habit, HabitData } from "../types";
import {
  activeHabits,
  amountOn,
  describeFrequency,
  isDone,
  isScheduled,
  missedTwice,
  normalizeHabitData,
  removeHabit,
  setAmount,
  sortByTime,
  toggleCompletion,
  MAX_HABITS,
  MAX_TARGET,
  NAME_MAX,
  NOTE_MAX,
} from "./habits";

const CREATED = new Date(2026, 1, 1, 12).toISOString();

function habit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: "a",
    name: "Read",
    createdAt: CREATED,
    frequency: "daily",
    weekdays: [],
    timesPerWeek: 3,
    target: null,
    unit: "",
    color: "blue",
    time: null,
    archivedAt: null,
    ...overrides,
  };
}

const EMPTY: HabitData = { habits: [], completions: {}, amounts: {}, sections: DEFAULT_SECTIONS };

test("normalizeHabitData returns an empty document for non-object input", () => {
  for (const raw of [null, undefined, "x", 42, [], true]) {
    assert.deepEqual(normalizeHabitData(raw), EMPTY, String(raw));
  }
});

test("normalizeHabitData drops habits without a usable id or name", () => {
  const cases: unknown[] = [
    { id: "", name: "Read" },
    { id: "x".repeat(65), name: "Read" },
    { id: 7, name: "Read" },
    { id: "a", name: "   " },
    { id: "a" },
    "not an object",
  ];
  const data = normalizeHabitData({ habits: [...cases, habit({ id: "ok" })] });
  assert.deepEqual(data.habits.map((h) => h.id), ["ok"]);
});

test("normalizeHabitData trims and truncates the name", () => {
  const [kept] = normalizeHabitData({ habits: [habit({ name: `  ${"n".repeat(200)}  ` })] }).habits;
  assert.equal(kept.name.length, NAME_MAX);
  assert.equal(kept.name, "n".repeat(NAME_MAX));
});

test("normalizeHabitData caps the number of habits", () => {
  const many = Array.from({ length: MAX_HABITS + 10 }, (_, i) => habit({ id: `h${i}` }));
  assert.equal(normalizeHabitData({ habits: many }).habits.length, MAX_HABITS);
});

test("frequency falls back to daily when unknown", () => {
  const cases: [unknown, string][] = [
    ["perWeek", "perWeek"],
    ["weekdays", "weekdays"],
    ["hourly", "daily"],
    [undefined, "daily"],
  ];
  for (const [input, expected] of cases) {
    const [kept] = normalizeHabitData({ habits: [habit({ frequency: input as Habit["frequency"] })] }).habits;
    assert.equal(kept.frequency, expected, String(input));
  }
});

test("weekdays are de-duplicated, sorted and limited to 0-6", () => {
  const raw = [5, 1, 1, 7, -1, 1.5, 3, "2"];
  const [kept] = normalizeHabitData({ habits: [habit({ frequency: "weekdays", weekdays: raw as number[] })] }).habits;
  assert.deepEqual(kept.weekdays, [1, 3, 5]);
});

test("a weekdays habit with no valid days is due every day", () => {
  const [kept] = normalizeHabitData({ habits: [habit({ frequency: "weekdays", weekdays: [9, -2] })] }).habits;
  assert.deepEqual(kept.weekdays, [0, 1, 2, 3, 4, 5, 6]);
});

test("timesPerWeek is clamped to 1-7, rounded, and defaults to 3", () => {
  const cases: [unknown, number][] = [
    [0, 1],
    [9, 7],
    [2.6, 3],
    [4, 4],
    ["x", 3],
    [Number.NaN, 3],
  ];
  for (const [input, expected] of cases) {
    const [kept] = normalizeHabitData({ habits: [habit({ timesPerWeek: input as number })] }).habits;
    assert.equal(kept.timesPerWeek, expected, String(input));
  }
});

test("target: positive numbers are kept and capped, anything else is a yes/no habit", () => {
  const cases: [unknown, number | null][] = [
    [0, null],
    [-5, null],
    ["8", null],
    [8, 8],
    [1e9, MAX_TARGET],
    [null, null],
  ];
  for (const [input, expected] of cases) {
    const [kept] = normalizeHabitData({ habits: [habit({ target: input as number | null })] }).habits;
    assert.equal(kept.target, expected, String(input));
  }
});

test("colour falls back to orange and time must be a 24-hour HH:MM", () => {
  const [bad] = normalizeHabitData({ habits: [habit({ color: "neon" as Habit["color"], time: "7:30" })] }).habits;
  assert.equal(bad.color, "orange");
  assert.equal(bad.time, null);

  const cases: [string, string | null][] = [
    ["07:30", "07:30"],
    ["23:59", "23:59"],
    ["24:00", null],
    ["12:60", null],
    ["7:30", null],
    ["noon", null],
  ];
  for (const [input, expected] of cases) {
    const [kept] = normalizeHabitData({ habits: [habit({ time: input })] }).habits;
    assert.equal(kept.time, expected, input);
  }
});

test("cue, tiny version and why are trimmed, capped, and left out when empty", () => {
  const [kept] = normalizeHabitData({
    habits: [habit({ cue: "  after coffee  ", tiny: "x".repeat(300), why: "   " })],
  }).habits;
  assert.equal(kept.cue, "after coffee");
  assert.equal(kept.tiny?.length, NOTE_MAX);
  assert.equal("why" in kept, false);
});

test("an invalid createdAt becomes the epoch, and an invalid archivedAt becomes null", () => {
  const [kept] = normalizeHabitData({ habits: [habit({ createdAt: "soon", archivedAt: "later" as never })] }).habits;
  assert.equal(kept.createdAt, new Date(0).toISOString());
  assert.equal(kept.archivedAt, null);
});

test("completions keep only known habit ids and real day keys", () => {
  const data = normalizeHabitData({
    habits: [habit({ id: "a" }), habit({ id: "b" })],
    completions: {
      "2026-03-05": ["a", "zzz", 3, "b"],
      "2026-03-06": ["zzz"],
      "03/07/2026": ["a"],
      "2026-03-08": "a",
    },
  });
  assert.deepEqual(data.completions, { "2026-03-05": ["a", "b"] });
});

test("amounts keep only known ids with positive finite values, capped at the maximum", () => {
  const data = normalizeHabitData({
    habits: [habit({ id: "a", target: 8 }), habit({ id: "b", target: 8 })],
    amounts: {
      "2026-03-05": { a: 3, b: 0, ghost: 4, c: -1 },
      "2026-03-06": { a: Number.NaN, b: "2" },
      "2026-03-07": { a: 1e9 },
      "2026-03-08": null,
    },
  });
  assert.deepEqual(data.amounts, {
    "2026-03-05": { a: 3 },
    "2026-03-07": { a: MAX_TARGET },
  });
});

test("sortByTime puts timed habits first in order, any-time habits last, ties kept in place", () => {
  const sorted = sortByTime([
    habit({ id: "any1", time: null }),
    habit({ id: "late", time: "21:30" }),
    habit({ id: "early", time: "07:00" }),
    habit({ id: "any2", time: null }),
    habit({ id: "early2", time: "07:00" }),
  ]);
  assert.deepEqual(sorted.map((h) => h.id), ["early", "early2", "late", "any1", "any2"]);
});

test("isScheduled: daily is every day, weekdays only on chosen days", () => {
  assert.equal(isScheduled(habit(), "2026-03-08"), true);
  const mondayWednesday = habit({ frequency: "weekdays", weekdays: [1, 3] });
  assert.equal(isScheduled(mondayWednesday, "2026-03-09"), true); // Monday
  assert.equal(isScheduled(mondayWednesday, "2026-03-10"), false); // Tuesday
  assert.equal(isScheduled(mondayWednesday, "2026-03-11"), true); // Wednesday
  assert.equal(isScheduled(habit({ frequency: "perWeek", timesPerWeek: 2 }), "2026-03-10"), true);
});

test("yes/no habits count 1 when ticked and 0 otherwise", () => {
  const yesNo = habit({ id: "a" });
  const data = normalizeHabitData({ habits: [yesNo], completions: { "2026-03-05": ["a"] } });
  assert.equal(amountOn(data, yesNo, "2026-03-05"), 1);
  assert.equal(amountOn(data, yesNo, "2026-03-06"), 0);
  assert.equal(isDone(data, yesNo, "2026-03-05"), true);
  assert.equal(isDone(data, yesNo, "2026-03-06"), false);
});

test("counted habits are done only when the amount reaches the target", () => {
  const counted = habit({ id: "w", target: 8, unit: "glasses" });
  const cases: [number, boolean][] = [
    [0, false],
    [7, false],
    [8, true],
    [12, true],
  ];
  for (const [amount, expected] of cases) {
    const data = normalizeHabitData({ habits: [counted], amounts: { "2026-03-05": { w: amount } } });
    assert.equal(isDone(data, counted, "2026-03-05"), expected, `amount ${amount}`);
  }
});

test("missedTwice: two missed scheduled days flag a habit, a done day clears it, weekly habits never do", () => {
  const h = habit({ id: "a" });
  const missing = normalizeHabitData({ habits: [h] });
  assert.equal(missedTwice(missing, h, "2026-03-10"), true);

  const oneMiss = normalizeHabitData({ habits: [h], completions: { "2026-03-09": ["a"] } });
  assert.equal(missedTwice(oneMiss, h, "2026-03-10"), false);

  const weekly = habit({ id: "a", frequency: "perWeek" });
  assert.equal(missedTwice(missing, weekly, "2026-03-10"), false);
});

test("missedTwice skips days the weekday habit is not due", () => {
  const monWed = habit({ id: "a", frequency: "weekdays", weekdays: [1, 3] });
  // Today is Thursday 2026-03-12. Due days back: Wed 03-11 and Mon 03-09, both missed.
  const data = normalizeHabitData({ habits: [monWed] });
  assert.equal(missedTwice(data, monWed, "2026-03-12"), true);
  // Today is Tuesday 2026-03-10. Tuesday and Sunday are not due, so Mon 03-09 is the only miss
  // before the habit's creation day (03-09 at noon) runs out.
  const newer = habit({
    id: "a",
    frequency: "weekdays",
    weekdays: [1, 3],
    createdAt: new Date(2026, 2, 9, 12).toISOString(),
  });
  assert.equal(missedTwice(normalizeHabitData({ habits: [newer] }), newer, "2026-03-10"), false);
});

test("toggleCompletion adds and removes an id, dropping an empty day, without mutating its input", () => {
  const start = { "2026-03-05": ["a"] };
  const added = toggleCompletion(start, "2026-03-05", "b");
  assert.deepEqual(added, { "2026-03-05": ["a", "b"] });
  assert.deepEqual(start, { "2026-03-05": ["a"] });

  const removed = toggleCompletion(start, "2026-03-05", "a");
  assert.deepEqual(removed, {});

  assert.deepEqual(toggleCompletion({}, "2026-03-06", "a"), { "2026-03-06": ["a"] });
});

test("setAmount rounds, clamps, and removes the entry at zero", () => {
  const cases: [number, number | null][] = [
    [2.6, 3],
    [-4, null],
    [0, null],
    [MAX_TARGET + 5, MAX_TARGET],
    [5, 5],
  ];
  for (const [input, expected] of cases) {
    const result = setAmount({}, "2026-03-05", "a", input);
    assert.equal(result["2026-03-05"]?.a ?? null, expected, String(input));
  }
});

test("setAmount keeps other habits on the same day and removes an emptied day", () => {
  const start = { "2026-03-05": { a: 3, b: 2 } };
  assert.deepEqual(setAmount(start, "2026-03-05", "a", 0), { "2026-03-05": { b: 2 } });
  assert.deepEqual(setAmount({ "2026-03-05": { a: 3 } }, "2026-03-05", "a", 0), {});
});

test("removeHabit drops the habit and its history only, and removes days left empty", () => {
  const data = normalizeHabitData({
    habits: [habit({ id: "a" }), habit({ id: "b", target: 5 })],
    completions: { "2026-03-05": ["a"], "2026-03-06": ["a", "b"] },
    amounts: { "2026-03-06": { b: 5 } },
  });
  const after = removeHabit(data, "a");
  assert.deepEqual(after.habits.map((h) => h.id), ["b"]);
  assert.deepEqual(after.completions, { "2026-03-06": ["b"] });
  assert.deepEqual(after.amounts, { "2026-03-06": { b: 5 } });

  const withoutB = removeHabit(after, "b");
  assert.deepEqual(withoutB, EMPTY);
});

test("activeHabits leaves out archived habits", () => {
  const list = [habit({ id: "a" }), habit({ id: "b", archivedAt: "2026-03-01T00:00:00.000Z" })];
  assert.deepEqual(activeHabits(list).map((h) => h.id), ["a"]);
});

test("describeFrequency names each schedule", () => {
  const cases: [Habit, string][] = [
    [habit(), "Every day"],
    [habit({ frequency: "perWeek", timesPerWeek: 4 }), "4× per week"],
    [habit({ frequency: "weekdays", weekdays: [1, 3, 5] }), "Mon, Wed, Fri"],
  ];
  for (const [h, expected] of cases) assert.equal(describeFrequency(h), expected);
});
