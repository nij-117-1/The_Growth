/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/composition-route.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { EXERCISES, exercisesFor, findExercise } from "../catalog";
import { studioExercises } from "./exercises";
import { findStudio } from "./studios";

const ROUTE_ID = "studio-photo-composition";

test("the route id resolves through the real catalog to the studio exercise", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise, "route exercise exists");
  assert.equal(exercise.id, ROUTE_ID);
  assert.equal(exercise.app, "studio");
  assert.equal(exercise.title, "Composition trainer");
  assert.equal(
    exercise,
    studioExercises.find((item) => item.id === ROUTE_ID),
    "same object as the studio list",
  );
  assert.ok(exercisesFor("studio").some((item) => item.id === ROUTE_ID), "listed under the studio app");
});

test("the back link of the route points to a studio that exists", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise?.back);
  const slug = exercise.back.href.replace("/create/studio/", "");
  assert.ok(exercise.back.href.startsWith("/create/studio/") && slug.length > 0, "back href is a studio page");
  const studio = findStudio(slug);
  assert.ok(studio, "the back target is a real studio");
  assert.equal(studio.name, exercise.back.label);
  assert.equal(exercise.group, studio.name);
});

test("near-miss and malformed ids do not resolve to the route exercise", () => {
  const badIds = [
    "",
    " ",
    "studio-photo-composition ",
    "studio-photo-composition/",
    "STUDIO-PHOTO-COMPOSITION",
    "studio-photo-compositions",
    "studio-photo-",
    "photo-composition",
    "studio-photography-composition",
    "studio-photo-composition?x=1",
  ];
  for (const id of badIds) {
    assert.equal(findExercise(id), undefined, JSON.stringify(id));
  }
});

test("every exercise id in the catalog is unique, so the route lookup is unambiguous", () => {
  const seen = new Set<string>();
  for (const exercise of EXERCISES) {
    assert.ok(!seen.has(exercise.id), `duplicate id ${exercise.id}`);
    seen.add(exercise.id);
  }
});

test("the route takes a photo or text (input is 'either', not text-only)", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise);
  assert.equal(exercise.input, "either");
});

test("the route's coach prompt says the model cannot hear or watch the work", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise);
  assert.ok(exercise.coach.includes("You cannot hear or watch the work"), "no-audio rule is in the coach prompt");
  assert.ok(exercise.challenge.includes("Ignore the Field value"), "field rule is in the challenge prompt");
});

test("the route has five distinct, non-blank starter tasks", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise);
  assert.equal(exercise.starters.length, 5);
  assert.ok(exercise.starters.every((task) => task.trim().length > 0), "no blank starters");
  assert.equal(new Set(exercise.starters).size, exercise.starters.length, "no repeated starters");
});
