/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/style-explorer.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { findExercise, exercisesFor } from "../catalog";
import { studioExercises } from "./exercises";
import { findStudio } from "./studios";

const ID = "studio-art-style";

test("/gym/x/studio-art-style resolves to the Style explorer exercise", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise, "route id must exist in the catalogue");
  assert.equal(exercise.id, ID);
  assert.equal(exercise.app, "studio");
  assert.equal(exercise.title, "Style explorer");
  assert.equal(exercise.group, "Drawing and art");
  assert.equal(exercise.minutes, 20);
});

test("an unknown id under /gym/x does not resolve (page calls notFound)", () => {
  for (const id of ["studio-art-nope", "studio-art", "", "STUDIO-ART-STYLE"]) {
    assert.equal(findExercise(id), undefined, id);
  }
});

test("the exercise is listed once in the studio catalogue", () => {
  const matches = exercisesFor("studio").filter((e) => e.id === ID);
  assert.equal(matches.length, 1);
  assert.equal(studioExercises.filter((e) => e.id === ID).length, 1);
});

test("Back returns to the Drawing and art studio, not the studio list", () => {
  const exercise = findExercise(ID);
  const studio = findStudio("art");
  assert.ok(studio);
  assert.deepEqual(exercise?.back, { href: "/create/studio/art", label: studio.name });
});

test("photo is optional: the art studio allows photos, and the exercise accepts text or photo", () => {
  const exercise = findExercise(ID);
  assert.equal(findStudio("art")?.photo, true);
  assert.equal(exercise?.input, "either");
});

test("the exercise does not ask for the person's Field", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  assert.notEqual(exercise.usesField, true);
  assert.match(exercise.challenge, /This is the Drawing and art studio\. Ignore the Field value/);
});

test("prompts keep the safety rule and never claim the coach can see or hear the work", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  assert.match(exercise.challenge, /include the key safety point/);
  assert.match(exercise.coach, /include the key safety point/);
  assert.match(exercise.coach, /You cannot hear or watch the work, so never claim you did\./);
});

test("the placeholder and the starters are usable", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  assert.equal(exercise.placeholder, "Which style did you try, and what did you change?");
  assert.equal(exercise.starters?.length, 5);
  const unique = new Set(exercise.starters);
  assert.equal(unique.size, exercise.starters?.length, "starters must be distinct");
  for (const starter of exercise.starters ?? []) {
    assert.ok(starter.trim().length > 0 && starter.length <= 2000, starter);
  }
});
