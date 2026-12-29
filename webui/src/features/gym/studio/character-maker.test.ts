/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/character-maker.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { EXERCISES, findExercise } from "../catalog";
import { findStudio } from "./studios";

const ID = "studio-writing-character";

test("the route id resolves to exactly one Character maker exercise", () => {
  const matches = EXERCISES.filter((exercise) => exercise.id === ID);
  assert.equal(matches.length, 1);
  assert.equal(findExercise(ID), matches[0]);
  assert.equal(findExercise("studio-writing-character-missing"), undefined);
});

test("the exercise has its fixed page details and sits under the Writing studio", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  const studio = findStudio("writing");
  assert.ok(studio);
  assert.equal(exercise.app, "studio");
  assert.equal(exercise.title, "Character maker");
  assert.equal(exercise.blurb, "Create someone who feels real.");
  assert.equal(exercise.group, studio.name);
  assert.equal(exercise.input, "text");
  assert.equal(exercise.minutes, 10);
  assert.equal(exercise.placeholder, "Who are they? What do they want and fear?");
  assert.deepEqual(exercise.back, { href: "/create/studio/writing", label: studio.name });
});

test("the starters are five distinct, non-blank character prompts", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  assert.equal(exercise.starters.length, 5);
  assert.equal(new Set(exercise.starters).size, exercise.starters.length);
  for (const starter of exercise.starters) {
    assert.ok(starter.trim().length >= 10, `starter too short: "${starter}"`);
    assert.ok(starter.length <= 200, `starter too long: "${starter}"`);
  }
});

test("the AI prompts ask for a character and keep the field, safety and text-only rules", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  assert.match(exercise.challenge, /character with a want, a fear and a habit/);
  assert.match(exercise.coach, /contradiction, specific detail and how the character would act under pressure/);
  // Both prompts must carry the studio's field rule and the safety rule.
  for (const prompt of [exercise.challenge, exercise.coach]) {
    assert.match(prompt, /This is the Writing studio\. Ignore the Field value unless it clearly belongs to Writing\./);
    assert.match(prompt, /If tools, heat, blades, chemicals, electricity or physical strain are involved/);
  }
  // The coach is the only one that talks about what the model can see, so it must carry the text-only rule.
  assert.match(exercise.coach, /You only get text \(and maybe a photo\)\./);
});
