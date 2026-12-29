/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/dialogue-practice.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { findExercise } from "../catalog";
import { readAttempts, updateAttempts } from "../lib/store";
import type { Attempt } from "../types";

const ID = "studio-writing-dialogue";

test("the route id resolves to the dialogue exercise, and unknown ids do not", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise, "exercise exists");
  assert.equal(exercise.id, ID);
  assert.equal(findExercise(`${ID}-missing`), undefined);
  assert.equal(findExercise(""), undefined);
});

test("the dialogue exercise is a text task in the Writing studio, with a back link there", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  assert.equal(exercise.app, "studio");
  assert.equal(exercise.group, "Writing");
  assert.equal(exercise.title, "Dialogue practice");
  assert.equal(exercise.input, "text");
  assert.equal(exercise.minutes, 10);
  assert.deepEqual(exercise.back, { href: "/create/studio/writing", label: "Writing" });
});

test("the placeholder shows the two-speaker script format", () => {
  assert.equal(findExercise(ID)?.placeholder, "A: …\nB: …");
});

test("the starter scenes are at least five, distinct and not blank", () => {
  const starters = findExercise(ID)?.starters ?? [];
  assert.ok(starters.length >= 5, `has ${starters.length} starters`);
  assert.equal(new Set(starters).size, starters.length, "no duplicates");
  for (const starter of starters) assert.ok(starter.trim().length > 0, "no blank starter");
});

test("the AI brief keeps the writing field rule and says it only sees text", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  assert.match(exercise.challenge, /two-person scene/);
  assert.match(exercise.challenge, /This is the Writing studio/);
  assert.match(exercise.coach, /cannot hear or watch/);
});

test("a dialogue attempt is saved for its owner only", async () => {
  const attempt: Attempt = {
    id: "dlg-1",
    exerciseId: ID,
    app: "studio",
    field: "",
    prompt: "Two siblings decide who keeps the family clock.",
    response: "A: Keep it, then.\nB: You never say what you want.",
    feedback: null,
    createdAt: "2026-06-01T09:00:00.000Z",
    updatedAt: "2026-06-01T09:00:00.000Z",
  };
  await updateAttempts("gia-dialogue", () => [attempt]);

  const owned = await readAttempts("gia-dialogue");
  assert.equal(owned.length, 1);
  assert.equal(owned[0].exerciseId, ID);
  assert.equal(owned[0].app, "studio");
  assert.deepEqual(await readAttempts("hal-dialogue"), []);
});
