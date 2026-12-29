/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/science-experiment.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { EXERCISES, findExercise, exercisesFor } from "../catalog";
import { studioExercises } from "./exercises";

const ROUTE_ID = "studio-science-experiment";

test("the route /gym/x/studio-science-experiment resolves to the Experiment designer", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise, "the page would call notFound()");
  assert.equal(exercise.id, ROUTE_ID);
  assert.equal(exercise.title, "Experiment designer");
  assert.equal(exercise.app, "studio");
  assert.equal(exercise.group, "Science and technology");
  assert.equal(exercise.minutes, 20);
  assert.equal(exercise.input, "text");
});

test("the route's exercise is the same object the studio catalogue holds", () => {
  const fromRoute = findExercise(ROUTE_ID);
  assert.equal(fromRoute, studioExercises.find((e) => e.id === ROUTE_ID));
  assert.ok(exercisesFor("studio").some((e) => e.id === ROUTE_ID));
});

test("the route's exercise has a back link to the science studio and five starter tasks", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise);
  assert.equal(exercise.back?.href, "/create/studio/science");
  assert.equal(exercise.back?.label, "Science and technology");
  assert.equal(exercise.starters.length, 5);
  assert.equal(exercise.starters[0], "Does water temperature change how fast sugar dissolves?");
});

test("unknown, near-miss and partial ids do not resolve, so the page shows not found", () => {
  const cases = [
    "",
    "studio-science",
    "studio-science-experiment ",
    "Studio-Science-Experiment",
    "studio-science-experiments",
    "studio-science-hypothesis-experiment",
    "experiment",
    "../studio-science-experiment",
  ];
  for (const id of cases) {
    assert.equal(findExercise(id), undefined, `"${id}" should not resolve`);
  }
});

test("the route's id is unique in the whole catalogue", () => {
  const matches = EXERCISES.filter((e) => e.id === ROUTE_ID);
  assert.equal(matches.length, 1);
});
