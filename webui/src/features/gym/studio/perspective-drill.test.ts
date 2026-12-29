/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/perspective-drill.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { findExercise } from "../catalog";
import { studioExercises } from "./exercises";

const ID = "studio-art-perspective";

test("the /gym/x/studio-art-perspective route resolves to the perspective drill", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise, "findExercise must find the drill, otherwise the page calls notFound()");
  assert.equal(exercise.id, ID);
  assert.equal(exercise.app, "studio");
});

test("an unknown or near-miss id does not resolve (the page shows notFound)", () => {
  for (const id of ["", "studio-art-perspectiv", "STUDIO-ART-PERSPECTIVE", "studio-art-perspective "]) {
    assert.equal(findExercise(id), undefined, JSON.stringify(id));
  }
});

test("the drill belongs to the Drawing and art studio and goes back there", () => {
  const exercise = findExercise(ID);
  assert.equal(exercise?.group, "Drawing and art");
  assert.equal(exercise?.back?.href, "/create/studio/art");
  assert.equal(exercise?.back?.label, "Drawing and art");
});

test("the drill takes text or a photo, lasts 15 minutes and does not ask for the Field", () => {
  const exercise = findExercise(ID);
  assert.equal(exercise?.input, "either");
  assert.equal(exercise?.minutes, 15);
  assert.equal(Boolean(exercise?.usesField), false);
});

test("the drill has five distinct, non-empty starter tasks within the length limit", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  assert.equal(exercise.starters.length, 5);
  assert.equal(new Set(exercise.starters).size, exercise.starters.length);
  for (const starter of exercise.starters) {
    assert.ok(starter.trim().length > 0, "starter must not be blank");
    assert.ok(starter.length <= 2000, "starter must fit the 2000 character limit");
  }
});

test("the coach prompt tells the model it cannot see or hear the work, so it never claims to", () => {
  const exercise = findExercise(ID);
  assert.match(exercise?.coach ?? "", /You only get text \(and maybe a photo\)\. You cannot hear or watch the work/);
});

test("the challenge and coach prompts keep the studio focus and the safety rule", () => {
  const exercise = findExercise(ID);
  for (const prompt of [exercise?.challenge ?? "", exercise?.coach ?? ""]) {
    assert.match(prompt, /This is the Drawing and art studio/);
    assert.match(prompt, /include the key safety point/);
  }
});

test("the perspective drill is listed once in the studio exercise set", () => {
  const matches = studioExercises.filter((e) => e.id === ID);
  assert.equal(matches.length, 1);
});
