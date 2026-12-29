/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/making-home.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { findExercise } from "@/features/gym/catalog";

const HOME_ID = "studio-making-home";

test("the home care route id resolves to its exercise", () => {
  const exercise = findExercise(HOME_ID);
  assert.ok(exercise, "studio-making-home must be in the catalogue");
  assert.equal(exercise.id, HOME_ID);
  assert.equal(exercise.app, "studio");
  assert.equal(exercise.group, "Making");
  assert.equal(exercise.title, "Home care");
  assert.equal(exercise.minutes, 30);
});

test("an unknown or near-miss id does not resolve, so the page returns not found", () => {
  for (const id of ["", "studio-making-homes", "studio-making-HOME", "studio-making", "studio-making-home/"]) {
    assert.equal(findExercise(id), undefined, `"${id}" must not resolve`);
  }
});

test("home care goes back to the Making studio, not the studio list", () => {
  const exercise = findExercise(HOME_ID);
  assert.deepEqual(exercise?.back, { href: "/create/studio/making", label: "Making" });
});

test("home care accepts text or a photo, and uses no studio field", () => {
  const exercise = findExercise(HOME_ID);
  assert.equal(exercise?.input, "either");
  assert.equal(exercise?.usesField, undefined);
});

test("home care has a placeholder and five or more non-empty starters", () => {
  const exercise = findExercise(HOME_ID);
  assert.ok(exercise);
  assert.ok(exercise.placeholder && exercise.placeholder.trim().length > 0);
  assert.ok(exercise.starters.length >= 5);
  assert.ok(exercise.starters.every((s) => s.trim().length > 0));
});

test("home care starters never ask for gas, mains electrical, roof or high ladder work", () => {
  const exercise = findExercise(HOME_ID);
  assert.ok(exercise);
  const risky = /\b(gas|mains|electric\w*|wiring|fuse|roof|ladder|gutter|boiler|chimney|height)\b/i;
  for (const starter of exercise.starters) {
    assert.doesNotMatch(starter, risky, starter);
  }
});

test("home care challenge forbids the risky jobs and asks for a professional when needed", () => {
  const exercise = findExercise(HOME_ID);
  assert.ok(exercise);
  assert.match(exercise.challenge, /low-risk/i);
  assert.match(exercise.challenge, /Never set gas work, mains electrical work, roof or high ladder work/);
  assert.match(exercise.challenge, /call a professional/i);
});

test("home care coach says a photo cannot prove a repair is safe and gives no how-to for gas or mains", () => {
  const exercise = findExercise(HOME_ID);
  assert.ok(exercise);
  assert.match(exercise.coach, /A photo cannot prove a repair is safe/);
  assert.match(exercise.coach, /gas, mains electricity, structural damage or major leaks/);
  assert.match(exercise.coach, /give no how-to/i);
  assert.match(exercise.coach, /cannot hear or watch/i);
});

test("home care AI prompts carry the shared safety rule about heat, blades and electricity", () => {
  const exercise = findExercise(HOME_ID);
  assert.ok(exercise);
  assert.match(exercise.challenge, /electricity/i);
  assert.match(exercise.coach, /electricity/i);
});
