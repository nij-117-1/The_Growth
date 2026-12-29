import { test } from "node:test";
import assert from "node:assert/strict";
import { findExercise } from "../catalog";
import { createExercises } from "./exercises";

const challenge = createExercises.find((exercise) => exercise.id === "create-challenge");

test("Creative Challenge is registered and reachable at /gym/x/create-challenge", () => {
  assert.ok(challenge, "create-challenge exists in createExercises");
  assert.strictEqual(findExercise("create-challenge"), challenge);
  assert.equal(findExercise("create-challenge-missing"), undefined);
});

test("Creative Challenge has the screen settings it needs", () => {
  assert.ok(challenge);
  assert.equal(challenge.app, "create");
  assert.equal(challenge.title, "Creative Challenge");
  assert.equal(challenge.minutes, 10);
  assert.equal(challenge.input, "either", "text or a photo of the made thing");
  assert.equal(challenge.usesField, true, "asks for the person's field");
  assert.ok(!challenge.askStuck, "does not ask what feels stuck");
  assert.ok(!challenge.private, "feedback is offered, not save-only");
});

test("Creative Challenge AI instructions match the 10 minute promise", () => {
  assert.ok(challenge);
  assert.match(challenge.challenge, /one small thing/);
  assert.match(challenge.challenge, /one clear limit/);
  assert.match(challenge.challenge, /10 minutes/);
  assert.ok(challenge.coach.length > 0);
});

test("Creative Challenge starters are usable with no AI", () => {
  assert.ok(challenge);
  assert.ok(challenge.starters.length >= 5, "at least five ready-made tasks");
  assert.equal(new Set(challenge.starters).size, challenge.starters.length, "no duplicate starters");
});

test("each Creative Challenge starter is a short, single-line task that ends a sentence", () => {
  assert.ok(challenge);
  for (const starter of challenge.starters) {
    assert.equal(starter, starter.trim(), `no outer spaces: ${starter}`);
    assert.ok(starter.length >= 15 && starter.length <= 200, `length of: ${starter}`);
    assert.ok(!/[\r\n]/.test(starter), `one line: ${starter}`);
    assert.match(starter, /[.?!”]$/, `ends a sentence: ${starter}`);
  }
});
