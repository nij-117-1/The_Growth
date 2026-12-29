/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/presence.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { EXERCISES, findExercise } from "../catalog";
import { studioExercises } from "./exercises";

const ID = "studio-performance-presence";

test("the route id resolves to exactly one exercise, the Stage presence tool", () => {
  const matches = EXERCISES.filter((e) => e.id === ID);
  assert.equal(matches.length, 1);
  assert.equal(findExercise(ID), matches[0]);
  assert.equal(findExercise(ID)?.title, "Stage presence");
});

test("unknown or near-miss ids do not resolve to the presence tool", () => {
  for (const bad of ["", "studio-performance-presenc", "studio-performance-presence/", "STUDIO-PERFORMANCE-PRESENCE"]) {
    assert.equal(findExercise(bad), undefined, `"${bad}" should not match`);
  }
});

test("the presence tool is a studio exercise under Performance, with a Back link to that studio", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  assert.equal(exercise.app, "studio");
  assert.equal(exercise.group, "Performance");
  assert.deepEqual(exercise.back, { href: "/create/studio/performance", label: "Performance" });
  assert.equal(exercise.minutes, 10);
  assert.equal(exercise.usesField, undefined);
});

test("the presence tool takes text only and has its own placeholder", () => {
  const exercise = findExercise(ID);
  assert.equal(exercise?.input, "text");
  assert.equal(exercise?.placeholder, "What did you do, and how did it feel?");
});

test("the presence tool has five distinct, non-empty starter tasks", () => {
  const starters = findExercise(ID)?.starters ?? [];
  assert.equal(starters.length, 5);
  assert.equal(new Set(starters).size, starters.length);
  for (const task of starters) assert.ok(task.trim().length > 0, task);
});

test("each starter task is a short, speakable or stillness task", () => {
  const starters = findExercise(ID)?.starters ?? [];
  for (const task of starters) {
    assert.match(task, /breathe|speak|say|look|walk|stop|silent|practise|minute|bow|exit|name/i, task);
  }
});

test("the presence challenge asks for a short speaking or entrance exercise and ignores the Field", () => {
  const { challenge } = findExercise(ID) ?? { challenge: "" };
  assert.match(challenge, /speaking or entrance exercise/);
  assert.match(challenge, /calm, clear presence/);
  assert.match(challenge, /Ignore the Field value/);
});

test("the presence coach looks at breath, posture, eye line, pace and never claims to have watched or heard", () => {
  const { coach } = findExercise(ID) ?? { coach: "" };
  for (const word of ["breath", "posture", "eye line", "pace"]) assert.match(coach, new RegExp(word));
  assert.match(coach, /You only get text/);
  assert.doesNotMatch(coach, /No audio is sent/);
});

test("the presence tool is listed once among the Performance studio's own tools", () => {
  const own = studioExercises.filter((e) => e.group === "Performance" && e.id.startsWith("studio-performance-") && !/-(learn|drill|master|project|feedback)$/.test(e.id));
  assert.equal(own.filter((e) => e.id === ID).length, 1);
});
