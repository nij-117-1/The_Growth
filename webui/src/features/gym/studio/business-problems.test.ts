/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/business-problems.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { findExercise } from "../catalog";

const ID = "studio-business-problems";

test("the route /gym/x/studio-business-problems resolves to the Problem finder exercise", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise, "the page must find the exercise by its URL id");
  assert.equal(exercise.id, ID);
  assert.equal(exercise.app, "studio");
  assert.equal(exercise.group, "Business and innovation");
  assert.equal(exercise.title, "Problem finder");
  assert.equal(exercise.input, "text", "business work is text only");
  assert.equal(exercise.minutes, 10);
});

test("unknown or near-miss ids do not resolve, so the page shows not found", () => {
  for (const id of ["", "studio-business-problem", "studio-business-problems/extra", "STUDIO-BUSINESS-PROBLEMS", "studio-business-"]) {
    assert.equal(findExercise(id), undefined, `"${id}" must not resolve`);
  }
});

test("the Problem finder goes back to the Business and innovation studio", () => {
  const exercise = findExercise(ID);
  assert.deepEqual(exercise?.back, { href: "/create/studio/business", label: "Business and innovation" });
});

test("the Problem finder has a placeholder and a blurb that are not empty", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise?.blurb.trim());
  assert.ok(exercise?.placeholder?.trim());
});

test("the starters are five distinct, non-empty tasks", () => {
  const starters = findExercise(ID)?.starters ?? [];
  assert.equal(starters.length, 5);
  assert.ok(starters.every((s) => s.trim().length > 0), "no empty starter");
  assert.equal(new Set(starters).size, starters.length, "no repeated starter");
});

test("the challenge asks for a real problem with who, when and what they do now", () => {
  const { challenge } = findExercise(ID) ?? { challenge: "" };
  assert.match(challenge, /real problem/i);
  assert.match(challenge, /who has it, when, and what they do today/i);
});

test("the challenge and coach keep the business field rule and the safety rule", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  for (const text of [exercise.challenge, exercise.coach]) {
    assert.match(text, /This is the Business and innovation studio/);
    assert.match(text, /physical strain/);
  }
});

test("the coach is told it cannot hear or watch the work", () => {
  assert.match(findExercise(ID)?.coach ?? "", /cannot hear or watch the work/);
});
