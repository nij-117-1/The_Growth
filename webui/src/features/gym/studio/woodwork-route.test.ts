/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/woodwork-route.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { findExercise } from "@/features/gym/catalog";
import { readAttempts, updateAttempts } from "@/features/gym/lib/store";
import { suggestsDanger } from "@/features/gym/feel/lib/safety";
import type { Attempt } from "@/features/gym/types";

const ROUTE_ID = "studio-making-woodwork";

const woodAttempt = (id: string, createdAt: string, overrides: Partial<Attempt> = {}): Attempt => ({
  id,
  exerciseId: ROUTE_ID,
  app: "studio",
  field: "",
  prompt: "Write a cut list for a small wall shelf.",
  response: "Two boards 60 cm, one 20 cm. Clamp before sawing.",
  feedback: null,
  createdAt,
  updatedAt: createdAt,
  ...overrides,
});

test("the route id resolves to the woodwork exercise, and near-miss ids do not", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise, "route id must resolve so the page does not 404");
  assert.equal(exercise.title, "Woodwork");
  assert.equal(findExercise("studio-making-woodwork-old"), undefined);
  assert.equal(findExercise("studio-making-Woodwork"), undefined);
  assert.equal(findExercise(""), undefined);
});

test("the woodwork screen takes text or a photo, needs no field, and is not private", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise);
  assert.equal(exercise.app, "studio");
  assert.equal(exercise.input, "either");
  assert.equal(exercise.usesField ?? false, false);
  assert.equal(exercise.askStuck ?? false, false);
  assert.equal(exercise.private ?? false, false);
  assert.equal(exercise.minutes, 30);
  assert.deepEqual(exercise.back, { href: "/create/studio/making", label: "Making" });
});

test("the woodwork starters are five distinct, non-empty tasks", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise);
  assert.equal(exercise.starters.length, 5);
  assert.ok(exercise.starters.every((task) => task.trim().length > 0));
  assert.equal(new Set(exercise.starters).size, exercise.starters.length, "starters must not repeat");
});

test("woodwork attempts are read back only for their owner", async () => {
  await updateAttempts("wren-owner", () => [woodAttempt("w1", "2026-07-01T09:00:00.000Z")]);
  assert.deepEqual(await readAttempts("olly-other"), []);
  const mine = await readAttempts("wren-owner");
  assert.deepEqual(mine.map((item) => item.id), ["w1"]);
  assert.equal(mine[0].exerciseId, ROUTE_ID);
});

test("woodwork history is filtered by exercise, so other exercises stay out", async () => {
  await updateAttempts("pim-mixed", () => [
    woodAttempt("w2", "2026-07-02T09:00:00.000Z"),
    woodAttempt("c1", "2026-07-03T09:00:00.000Z", { exerciseId: "studio-making-cooking", app: "studio" }),
  ]);
  const wood = (await readAttempts("pim-mixed")).filter((item) => item.exerciseId === ROUTE_ID);
  assert.deepEqual(wood.map((item) => item.id), ["w2"]);
});

test("deleting one woodwork attempt keeps the others", async () => {
  await updateAttempts("quin-delete", () => [
    woodAttempt("d1", "2026-07-04T09:00:00.000Z"),
    woodAttempt("d2", "2026-07-05T09:00:00.000Z"),
  ]);
  const after = await updateAttempts("quin-delete", (list) => list.filter((item) => item.id !== "d1"));
  assert.deepEqual(after.map((item) => item.id), ["d2"]);
});

test("ordinary woodwork wording, including a small cut on a finger, is not flagged as danger", () => {
  assert.equal(suggestsDanger("I cut my finger on the chisel, so I stopped and cleaned it."), false);
  assert.equal(suggestsDanger("Sand the offcut with 120 grit, then 240."), false);
});

test("clear danger wording is still flagged on the woodwork screen", () => {
  assert.equal(suggestsDanger("I want to hurt myself with the saw"), true);
});
