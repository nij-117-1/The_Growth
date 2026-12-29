/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/art-shapes.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { exercisesFor, findExercise } from "../catalog";

const ID = "studio-art-shapes";

test("the route /gym/x/studio-art-shapes resolves to the Shape drills exercise", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise, "findExercise must find the id the [id] page uses");
  assert.equal(exercise.id, ID);
  assert.equal(exercise.app, "studio");
  assert.equal(exercise.title, "Shape drills");
  assert.ok(exercisesFor("studio").some((e) => e.id === ID), "listed under the studio app");
});

test("an unknown id under /gym/x does not resolve (the page calls notFound)", () => {
  for (const id of ["", "studio-art-shape", "studio-art-shapes-x", "ART-SHAPES"]) {
    assert.equal(findExercise(id), undefined, `"${id}" should not resolve`);
  }
});

test("Shape drills is a 10-minute exercise that accepts text or a photo", () => {
  const exercise = findExercise(ID);
  assert.equal(exercise?.minutes, 10);
  assert.equal(exercise?.input, "either", "a drawing can be sent as a photo, but the photo is optional");
});

test("Shape drills links back to the Drawing and art studio", () => {
  const exercise = findExercise(ID);
  assert.deepEqual(exercise?.back, { href: "/create/studio/art", label: "Drawing and art" });
});

test("Shape drills does not ask for a field, what feels stuck, or private content", () => {
  const exercise = findExercise(ID);
  assert.ok(!exercise?.usesField, "usesField");
  assert.ok(!exercise?.askStuck, "askStuck");
  assert.ok(!exercise?.private, "private");
});

test("Shape drills has at least five ready-made starter tasks that work with no AI", () => {
  const exercise = findExercise(ID);
  const starters = exercise?.starters ?? [];
  assert.ok(starters.length >= 5, `got ${starters.length}`);
  assert.equal(new Set(starters).size, starters.length, "starters must not repeat");
  for (const starter of starters) {
    assert.ok(starter.trim().length > 0, "starter must not be blank");
    assert.ok(starter.length <= 2000, "starter must fit the prompt limit");
  }
});

test("Shape drills' starters are drawing tasks built from simple shapes", () => {
  const starters = findExercise(ID)?.starters ?? [];
  const mentionsShapes = starters.filter((s) => /circle|box|cylinder|sphere|ellipse|shape/i.test(s));
  assert.equal(mentionsShapes.length, starters.length, "every starter should use simple shapes");
});

test("Shape drills has a challenge and coach instruction for the AI", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise?.challenge && exercise.challenge.trim().length > 0);
  assert.ok(exercise?.coach && exercise.coach.trim().length > 0);
});
