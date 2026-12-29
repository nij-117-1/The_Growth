/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/science-invention.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { EXERCISES, findExercise } from "../catalog";
import { studioExercises } from "./exercises";

const ROUTE_ID = "studio-science-invention";

test("the route /gym/x/studio-science-invention resolves to the Invention lab", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise, "the page would call notFound()");
  assert.equal(exercise.id, ROUTE_ID);
  assert.equal(exercise.title, "Invention lab");
  assert.equal(exercise.blurb, "Sketch something new that works.");
  assert.equal(exercise.app, "studio");
  assert.equal(exercise.group, "Science and technology");
  assert.equal(exercise.minutes, 25);
});

test("the invention lab accepts a text answer or a photo, and never asks for a field", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise);
  assert.equal(exercise.input, "either");
  assert.notEqual(exercise.usesField, true);
  assert.notEqual(exercise.askStuck, true);
  assert.notEqual(exercise.private, true);
});

test("the route's exercise is the same object the studio catalogue holds", () => {
  const fromRoute = findExercise(ROUTE_ID);
  assert.equal(fromRoute, studioExercises.find((e) => e.id === ROUTE_ID));
});

test("the back link returns to the science studio", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise);
  assert.equal(exercise.back?.href, "/create/studio/science");
  assert.equal(exercise.back?.label, "Science and technology");
});

test("the five starter tasks are unique, non-empty and each asks for an invention", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise);
  assert.equal(exercise.starters.length, 5);
  assert.equal(new Set(exercise.starters).size, 5, "duplicate starters");
  assert.equal(exercise.starters[0], "Invent a way to remember an umbrella.");
  for (const s of exercise.starters) {
    assert.ok(s.trim().length > 0, "empty starter");
    assert.match(s, /^Invent /, `"${s}" should start with Invent`);
  }
});

test("the AI task asks for a user, a need and one limit; the coach looks at failure and a cheap prototype", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise);
  assert.match(exercise.challenge, /Set an invention challenge with a user, a need and one limit\./);
  assert.match(exercise.coach, /what could fail/);
  assert.match(exercise.coach, /first cheap prototype/);
  assert.match(exercise.placeholder, /What it does, how it works, and what you would build first\./);
});

test("the invention exercise carries the shared safety rule and the no-audio honesty rule", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise);
  assert.ok(
    exercise.challenge.includes(
      "If tools, heat, blades, chemicals, electricity or physical strain are involved, include the key safety point.",
    ),
    "challenge lacks safety rule",
  );
  assert.ok(
    exercise.coach.includes(
      "If tools, heat, blades, chemicals, electricity or physical strain are involved, include the key safety point.",
    ),
    "coach lacks safety rule",
  );
  assert.match(exercise.coach, /You cannot hear or watch the work/);
});

test("unknown, near-miss and partial ids do not resolve, so the page shows not found", () => {
  const cases = [
    "",
    "studio-science",
    "studio-science-invention ",
    "Studio-Science-Invention",
    "studio-science-inventions",
    "studio-science-invention-lab",
    "invention",
    "studio-science-experiment-invention",
    "../studio-science-invention",
  ];
  for (const id of cases) {
    assert.equal(findExercise(id), undefined, `"${id}" should not resolve`);
  }
});

test("the route's id is unique in the whole catalogue", () => {
  const matches = EXERCISES.filter((e) => e.id === ROUTE_ID);
  assert.equal(matches.length, 1);
});
