/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/lib/music-route.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { logPractice, readPracticeLog } from "../../practice/lib/store";
import { EAR_MODES } from "./music";
import { DAILY, WEEKS, currentWeek, todaySteps, weekPassed, type Week } from "./ladder";
import type { StudioRow } from "./results";

const TODAY = "2026-12-27";
const row = (activity: string, correct = 1, total = 1, day = TODAY): StudioRow => ({ activity, correct, total, day });
const many = (count: number, make: () => StudioRow) => Array.from({ length: count }, make);

/** Rows that pass one week on both ear and rhythm, saved on earlier days. */
const passing = (week: Week): StudioRow[] => [
  ...many(20, () => row(`ear.${week.earMode}.Octave`, 1, 1, "2026-12-01")),
  ...many(5, () => row(`rhythm.${week.rhythm}`, 8, 10, "2026-12-01")),
];

test("every week of the path uses a real ear mode and a real rhythm level", () => {
  const modes = new Set(EAR_MODES.map((mode) => mode.id));
  for (const week of WEEKS) {
    assert.ok(modes.has(week.earMode), `unknown ear mode "${week.earMode}" in "${week.title}"`);
    assert.ok(["Easy", "Medium", "Hard"].includes(week.rhythm), `bad rhythm level in "${week.title}"`);
  }
});

test("the step links point at tools that exist and open the right mode or level", () => {
  const steps = todaySteps([], WEEKS[2], TODAY);
  const [ear, rhythm] = steps;
  assert.equal(ear.href, `/create/studio/ear-trainer?mode=${WEEKS[2].earMode}`);
  assert.equal(rhythm.href, `/create/studio/rhythm-trainer?level=${WEEKS[2].rhythm}`);
  for (const step of steps) {
    const page = step.href.split("?")[0];
    assert.ok(existsSync(path.join(process.cwd(), "src/app/(authenticated)", page, "page.tsx")), `missing page ${page}`);
  }
});

test("a new learner starts at week 1 with nothing done", () => {
  assert.equal(currentWeek([]), 0);
  const steps = todaySteps([], WEEKS[0], TODAY);
  assert.deepEqual(steps.map((step) => step.done), [false, false, false]);
  assert.equal(steps[0].detail, `Higher or lower: 0 of ${DAILY.earAnswers} answers`);
});

test("a week needs its ear mode and its rhythm level, not just any answers", () => {
  const earOnly = many(20, () => row("ear.direction.Higher"));
  const rhythmOnly = many(5, () => row("rhythm.Easy", 10, 10));
  assert.equal(weekPassed([...earOnly], WEEKS[0]), false);
  assert.equal(weekPassed([...rhythmOnly], WEEKS[0]), false);
  // Week 3 uses the Medium rhythm level, so Easy rounds do not count for it.
  assert.equal(weekPassed([...passing(WEEKS[0]), ...many(5, () => row("rhythm.Easy", 10, 10))], WEEKS[2]), false);
});

test("the path moves on one week at a time and ends after the last week", () => {
  let rows: StudioRow[] = [];
  WEEKS.forEach((week, index) => {
    assert.equal(currentWeek(rows), index, `before passing week ${index + 1}`);
    rows = [...rows, ...passing(week)];
  });
  assert.equal(currentWeek(rows), WEEKS.length);
  const done = todaySteps(rows, WEEKS[WEEKS.length - 1], TODAY);
  assert.equal(done.length, 3);
});

test("ear and rhythm counts stop at the daily target and turn done exactly on it", () => {
  const cases: [earCount: number, rhythmCount: number, earDone: boolean, rhythmDone: boolean][] = [
    [DAILY.earAnswers - 1, DAILY.rhythmRounds - 1, false, false],
    [DAILY.earAnswers, DAILY.rhythmRounds, true, true],
    [DAILY.earAnswers + 25, DAILY.rhythmRounds + 4, true, true],
  ];
  for (const [earCount, rhythmCount, earDone, rhythmDone] of cases) {
    const rows = [
      ...many(earCount, () => row(`ear.${WEEKS[0].earMode}.Higher`)),
      ...many(rhythmCount, () => row(`rhythm.${WEEKS[0].rhythm}`, 1, 1)),
    ];
    const [ear, rhythm] = todaySteps(rows, WEEKS[0], TODAY);
    assert.equal(ear.done, earDone, `ear with ${earCount}`);
    assert.equal(rhythm.done, rhythmDone, `rhythm with ${rhythmCount}`);
    assert.equal(ear.detail.startsWith(`Higher or lower: ${Math.min(earCount, DAILY.earAnswers)} of`), true);
  }
});

test("a recorded 'Sing or play' is marked done for today only", () => {
  assert.equal(todaySteps([row("record", 0, 0, "2026-12-26")], WEEKS[0], TODAY)[2].done, false);
  assert.equal(todaySteps([row("record", 0, 0, TODAY)], WEEKS[0], TODAY)[2].done, true);
});

test("practice logs are kept per user: one learner never sees another's studio results", async () => {
  await logPractice("alice-test", { kind: "studio", activity: "ear.direction.Higher", correct: 4, total: 5, ms: null });
  await logPractice("bob-test", { kind: "studio", activity: "rhythm.Easy", correct: 1, total: 3, ms: null });
  const alice = await readPracticeLog("alice-test");
  const bob = await readPracticeLog("bob-test");
  assert.deepEqual(alice.map((entry) => [entry.kind, entry.activity, entry.correct, entry.total]), [["studio", "ear.direction.Higher", 4, 5]]);
  assert.deepEqual(bob.map((entry) => entry.activity), ["rhythm.Easy"]);
  assert.equal(Number.isNaN(Date.parse(alice[0].at)), false);
  assert.deepEqual(await readPracticeLog("carol-test"), []);
});

test("an unsafe username cannot reach another user's log", async () => {
  await assert.rejects(() => readPracticeLog("../alice-test"), /Invalid username/);
  await assert.rejects(() => logPractice("..", { kind: "studio", activity: "ear", correct: 0, total: 0, ms: null }), /Invalid username/);
});
