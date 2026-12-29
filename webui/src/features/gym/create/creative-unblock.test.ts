import { test } from "node:test";
import assert from "node:assert/strict";
import { EXERCISES, findExercise } from "../catalog";
import { createExercises } from "./exercises";

const unblock = createExercises.find((exercise) => exercise.id === "create-unblock");

test("Creative Unblock is registered and reachable at /gym/x/create-unblock", () => {
  assert.ok(unblock, "create-unblock exists in createExercises");
  assert.strictEqual(findExercise("create-unblock"), unblock);
  assert.equal(findExercise("create-unblock-missing"), undefined);
});

test("Creative Unblock has the screen settings it needs", () => {
  assert.ok(unblock);
  assert.equal(unblock.app, "create");
  assert.equal(unblock.title, "Creative Unblock");
  assert.equal(unblock.minutes, 3);
  assert.equal(unblock.input, "text", "a stuck person writes a few words, no photo");
  assert.ok(unblock.askStuck, "asks what feels stuck, so the task fits the real block");
  assert.ok(unblock.usesField, "asks for the person's field, so the tiny step fits what they make");
  assert.ok(!unblock.private, "feedback is offered, not save-only");
});

test("Creative Unblock AI instructions keep the tiny, no-pressure promise", () => {
  assert.ok(unblock);
  assert.match(unblock.challenge, /one tiny/);
  assert.match(unblock.challenge, /under two minutes/);
  assert.match(unblock.challenge, /No pressure and no blame/);
  assert.match(unblock.coach, /never blame/);
  assert.match(unblock.coach, /exactly one tiny action/);
  assert.match(unblock.coach, /under two minutes/);
  assert.ok(unblock.placeholder.length > 0);
});

test("Creative Unblock starters work with no AI", () => {
  assert.ok(unblock);
  assert.ok(unblock.starters.length >= 5, "at least five ready-made tasks");
  assert.equal(new Set(unblock.starters).size, unblock.starters.length, "no duplicate starters");
});

test("each Creative Unblock starter is one short line that ends a sentence", () => {
  assert.ok(unblock);
  for (const starter of unblock.starters) {
    assert.ok(starter.trim().length > 0, "starter is not blank");
    assert.ok(!/[\r\n]/.test(starter), `starter is one line: ${starter}`);
    assert.ok(starter.length <= 160, `starter is short: ${starter}`);
    assert.match(starter, /[.?!…”]$/, `starter ends a sentence: ${starter}`);
  }
});

test("Creative Unblock id is unique across every app", () => {
  const matches = EXERCISES.filter((exercise) => exercise.id === "create-unblock");
  assert.equal(matches.length, 1);
});
