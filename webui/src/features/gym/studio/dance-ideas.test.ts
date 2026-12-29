/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/dance-ideas.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { EXERCISES, findExercise } from "../catalog";
import { studioExercises } from "./exercises";

const ID = "studio-performance-dance";

test("the route id resolves to exactly one exercise, the Dance ideas tool", () => {
  const matches = EXERCISES.filter((e) => e.id === ID);
  assert.equal(matches.length, 1);
  assert.equal(findExercise(ID), matches[0]);
  assert.equal(findExercise(ID)?.title, "Dance ideas");
});

test("the dance tool is a studio exercise, grouped under Performance, with a Back link to that studio", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  assert.equal(exercise.app, "studio");
  assert.equal(exercise.group, "Performance");
  assert.deepEqual(exercise.back, { href: "/create/studio/performance", label: "Performance" });
  assert.equal(exercise.minutes, 15);
  assert.equal(exercise.usesField, undefined);
});

test("the dance tool takes text only, since no photo can show movement", () => {
  const exercise = findExercise(ID);
  assert.equal(exercise?.input, "text");
  assert.equal(exercise?.placeholder, "Describe your moves by counts.");
});

test("the dance tool has five distinct, non-empty starter tasks written as counts or moves", () => {
  const starters = findExercise(ID)?.starters ?? [];
  assert.equal(starters.length, 5);
  assert.equal(new Set(starters).size, starters.length);
  for (const task of starters) {
    assert.ok(task.trim().length > 0);
    assert.match(task, /count|arms|back|shape|step|move|dance|slow|stay|travel/i, task);
  }
});

test("the dance challenge asks for counts, a movement quality and a safe, adaptable option", () => {
  const { challenge } = findExercise(ID) ?? { challenge: "" };
  assert.match(challenge, /counts/);
  assert.match(challenge, /quality of movement/);
  assert.match(challenge, /safe, adaptable option/);
  assert.match(challenge, /physical strain/);
});

test("the dance coach offers a seated or gentler option and never claims to have watched the moves", () => {
  const { coach } = findExercise(ID) ?? { coach: "" };
  assert.match(coach, /seated or gentler option/);
  assert.match(coach, /You only get text/);
  assert.doesNotMatch(coach, /No audio is sent/);
});

test("the dance tool is listed once among the Performance studio's own tools", () => {
  const own = studioExercises.filter((e) => e.group === "Performance" && e.id.startsWith("studio-performance-") && !/-(learn|drill|master|project|feedback)$/.test(e.id));
  assert.equal(own.filter((e) => e.id === ID).length, 1);
});
