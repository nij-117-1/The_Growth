/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/crafts.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { findExercise } from "../catalog";

const ID = "studio-making-crafts";

test("the crafts route id resolves to its exercise", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise, "crafts must be findable by its route id");
  assert.equal(exercise.id, ID);
  assert.equal(exercise.app, "studio");
  assert.equal(exercise.group, "Making");
  assert.equal(exercise.title, "Crafts");
  assert.equal(exercise.minutes, 30);
  assert.equal(exercise.input, "either");
  assert.equal(exercise.usesField, undefined, "crafts does not ask for a field");
});

test("unknown or near-miss route ids resolve to nothing, so the page shows not found", () => {
  const misses = ["", "studio-making-crafts-extra", "studio-making-Crafts", "studio-making-craft", "studio-making-"];
  for (const id of misses) assert.equal(findExercise(id), undefined, `"${id}" should not resolve`);
});

test("crafts goes back to the making studio", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  assert.deepEqual(exercise.back, { href: "/create/studio/making", label: "Making" });
});

test("crafts has at least five distinct, non-empty starter tasks", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  assert.ok(exercise.starters.length >= 5, "needs at least 5 starters");
  assert.ok(exercise.starters.every((s) => s.trim().length > 0), "no empty starter");
  assert.equal(new Set(exercise.starters).size, exercise.starters.length, "starters must not repeat");
});

test("crafts starters stay on small hand-made work with household materials", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  const lantern = exercise.starters.find((s) => /lantern/i.test(s));
  assert.ok(lantern, "a lantern starter exists");
  assert.match(lantern, /battery/i, "a jar lantern must use a battery light, not a flame");
});

test("crafts challenge and coach carry the shared safety and no-audio rules", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  assert.match(exercise.challenge, /heat, blades/i);
  assert.match(exercise.coach, /heat, blades/i);
  assert.match(exercise.coach, /cannot hear or watch/i);
  assert.match(exercise.challenge, /Field/i, "the field rule for a fixed studio is present");
});

test("crafts has a non-empty placeholder and blurb", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  assert.ok(exercise.placeholder.trim().length > 0);
  assert.ok(exercise.blurb.trim().length > 0);
});
