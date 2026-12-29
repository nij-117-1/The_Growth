/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/hypothesis.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { findExercise } from "../catalog";
import { studioExercises } from "./exercises";

const ROUTE_ID = "studio-science-hypothesis";

test("the /gym/x/studio-science-hypothesis route id resolves to the Hypothesis maker exercise", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise, "route id should resolve");
  assert.equal(exercise.id, ROUTE_ID);
  assert.equal(exercise.app, "studio");
  assert.equal(exercise.group, "Science and technology");
  assert.equal(exercise.title, "Hypothesis maker");
  assert.equal(exercise.blurb, "Turn a wondering into a testable claim.");
  assert.equal(exercise.input, "text");
  assert.equal(exercise.minutes, 10);
  assert.equal(exercise.placeholder, "If …, then …, because …");
  assert.equal(exercise.back?.href, "/create/studio/science");
  assert.equal(exercise.back?.label, "Science and technology");
});

test("near-miss and unknown ids do not resolve to the hypothesis exercise", () => {
  const cases = [
    "",
    "studio-science",
    "studio-science-hypothesis-old",
    "studio-science-hypothesi",
    "STUDIO-SCIENCE-HYPOTHESIS",
    "studio-science-hypothesis/",
    " studio-science-hypothesis",
  ];
  for (const id of cases) {
    assert.equal(findExercise(id)?.id === ROUTE_ID, false, `"${id}" should not match`);
  }
});

test("the hypothesis starters are five unique, non-empty observations", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise);
  assert.equal(exercise.starters.length, 5);
  assert.equal(new Set(exercise.starters).size, 5);
  for (const s of exercise.starters) assert.ok(s.trim().length > 0 && s.length <= 2000, s);
});

test("the hypothesis challenge asks for a testable claim with an if/then/because shape", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise);
  assert.match(exercise.challenge, /Give an observation and ask for a hypothesis: if, then, because, and what would prove it wrong\./);
});

test("the hypothesis coach checks testability, the named variable and the disproving result", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise);
  assert.match(exercise.coach, /Check it is testable, names the variable and says what result would disprove it\./);
});

test("the hypothesis exercise is listed once in the studio exercises", () => {
  const matches = studioExercises.filter((e) => e.id === ROUTE_ID);
  assert.equal(matches.length, 1);
});
