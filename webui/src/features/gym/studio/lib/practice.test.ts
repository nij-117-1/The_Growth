/** Run from webui/: node -e "require('jiti')(process.cwd())('./src/features/gym/studio/lib/practice.test.ts')" */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMusic } from "./chords";
import { WEEKS, currentWeek, todaySteps } from "./ladder";
import { rowsFor, weakest, weekTrend, type StudioRow } from "./results";

const row = (activity: string, correct = 1, total = 1, day = "2026-12-25"): StudioRow => ({ activity, correct, total, day });
const many = (count: number, make: () => StudioRow) => Array.from({ length: count }, make);

test("a prefix matches whole parts only", () => {
  assert.equal(rowsFor([row("ear.easy.Octave"), row("ear.easyish.x")], "ear.easy").length, 1);
});

test("week trend compares the last two weeks", () => {
  const rows = [row("ear.a", 1, 2, "2026-12-25"), row("ear.a", 1, 1, "2026-12-18"), row("ear.a", 0, 1, "2026-12-01")];
  assert.deepEqual(weekTrend(rows, "2026-12-25"), { now: 50, before: 100 });
  assert.deepEqual(weekTrend([], "2026-12-25"), { now: null, before: null });
});

test("weakest needs three answers and under 80 percent", () => {
  const rows = [...many(3, () => row("ear.pair.Octave", 0)), ...many(3, () => row("ear.pair.Perfect 5th")), row("ear.pair.Other", 0)];
  assert.deepEqual(weakest(rows, "ear.pair"), ["Octave"]);
});

test("a week needs both ear and rhythm, and stays passed", () => {
  const ear = many(20, () => row("ear.direction.Higher"));
  assert.equal(currentWeek(ear), 0);
  const passed = [...ear, ...many(5, () => row("rhythm.Easy", 80, 100))];
  assert.equal(currentWeek(passed), 1);
  assert.equal(currentWeek([...passed, ...many(30, () => row("ear.direction.Higher", 0))]), 1);
});

test("today's steps count only today", () => {
  const rows = [...many(10, () => row("ear.direction.Lower", 0, 1, "2026-12-24")), row("record")];
  assert.deepEqual(todaySteps(rows, WEEKS[0], "2026-12-25").map((step) => step.done), [false, false, true]);
});

test("chords and notes are read, the rest reported", () => {
  const chords = parseMusic("C Am, F#m7 | H", "chords");
  assert.deepEqual(chords.sounds.map((s) => s.notes[0]), [48, 57, 54]);
  assert.deepEqual(chords.bad, ["H"]);
  assert.deepEqual(parseMusic("c4 A4 Bb", "notes").sounds.map((s) => s.notes[0]), [60, 69, 70]);
  assert.deepEqual(parseMusic("Cm C__proto__ Cconstructor", "chords").bad, ["C__proto__", "Cconstructor"]);
});
