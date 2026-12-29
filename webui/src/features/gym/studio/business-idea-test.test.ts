/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/business-idea-test.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { findExercise } from "../catalog";

const ROUTE_ID = "studio-business-idea-test";

test("the route id resolves to the Idea tester exercise", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise, "the /gym/x/[id] page needs this id to exist");
  assert.equal(exercise.id, ROUTE_ID);
  assert.equal(exercise.title, "Idea tester");
  assert.equal(exercise.app, "studio");
  assert.equal(exercise.group, "Business and innovation");
});

test("the Idea tester is text only and asks for no field, so no photo or field is sent", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise);
  assert.equal(exercise.input, "text");
  assert.equal(exercise.usesField ?? false, false);
  assert.equal(exercise.private ?? false, false, "a business idea is not a private diary entry");
});

test("the Idea tester goes back to the business studio page", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.deepEqual(exercise?.back, { href: "/create/studio/business", label: "Business and innovation" });
});

test("near-miss and unsafe ids do not resolve, so the page shows not found", () => {
  const badIds = [
    "",
    "studio-business-idea",
    "studio-business-idea-test/",
    "studio-business-idea-test?x=1",
    "studio-business-idea-test ",
    " studio-business-idea-test",
    "STUDIO-BUSINESS-IDEA-TEST",
    "../studio-business-idea-test",
    "studio-business-idea-test/../x",
  ];
  for (const id of badIds) {
    assert.equal(findExercise(id), undefined, JSON.stringify(id));
  }
});

test("the Idea tester starters are short enough to show as a task", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise);
  assert.ok(exercise.starters.length >= 5);
  for (const starter of exercise.starters) {
    assert.ok(starter.trim().length > 0);
    assert.ok(starter.length <= 2000, "starters must fit the prompt limit");
  }
});
