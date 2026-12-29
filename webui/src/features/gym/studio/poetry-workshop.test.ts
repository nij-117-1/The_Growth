/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/poetry-workshop.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { findExercise } from "../catalog";
import { LIMITS } from "../types";

const ID = "studio-writing-poetry";

test("the poetry workshop is registered on the shared exercise route", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise, "exercise found by its route id");
  assert.equal(exercise.app, "studio");
  assert.equal(exercise.group, "Writing");
  assert.equal(exercise.title, "Poetry workshop");
  assert.equal(exercise.blurb, "Write a short poem and sharpen it.");
  assert.equal(exercise.minutes, 15);
  assert.equal(exercise.usesField, undefined, "does not ask for a field");
});

test("the poetry workshop goes back to the Writing studio", () => {
  const exercise = findExercise(ID);
  assert.deepEqual(exercise?.back, { href: "/create/studio/writing", label: "Writing" });
});

test("the poetry workshop takes typed text only, never a photo", () => {
  const exercise = findExercise(ID);
  assert.equal(exercise?.input, "text");
  assert.doesNotMatch(exercise?.placeholder ?? "", /photo|picture|image/i);
});

test("the poetry starters are distinct poem tasks that fit the prompt limit", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  assert.ok(exercise.starters.length >= 5, `has ${exercise.starters.length} starters`);
  assert.equal(new Set(exercise.starters).size, exercise.starters.length, "no duplicates");
  for (const task of exercise.starters) {
    assert.match(task, /^Write /, `task is an instruction: ${task}`);
    assert.match(task, /poem|haiku|lines/i, `task names a poem form: ${task}`);
    assert.ok(task.length <= LIMITS.prompt, `fits the prompt limit: ${task}`);
  }
});

test("the AI coach is told it only sees text, so it never claims to have heard or read a performance", () => {
  const exercise = findExercise(ID);
  assert.match(exercise?.coach ?? "", /You only get text/);
  assert.match(exercise?.coach ?? "", /cannot hear or watch/);
});

test("the AI task is built from the poetry challenge, not from another exercise", () => {
  const exercise = findExercise(ID);
  assert.match(exercise?.challenge ?? "", /poem task/i);
  assert.match(exercise?.challenge ?? "", /subject and one gentle form limit/i);
});
