/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/photo-editing.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { findExercise } from "../catalog";
import { readAttempts, updateAttempts } from "../lib/store";
import { normalizeAttempts } from "../lib/attempts";
import type { Attempt } from "../types";

const ID = "studio-photo-editing";

const attempt = (id: string, exerciseId: string, createdAt: string, overrides: Partial<Attempt> = {}): Attempt => ({
  id,
  exerciseId,
  app: "studio",
  field: "",
  prompt: "Crop one photo until only the main idea remains.",
  response: "I cut the empty sky and kept the bird.",
  feedback: null,
  createdAt,
  updatedAt: createdAt,
  ...overrides,
});

test("the /gym/x/studio-photo-editing route resolves to the editing exercise", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise, "exercise exists");
  assert.equal(exercise.id, ID);
  assert.equal(exercise.app, "studio");
  assert.equal(exercise.title, "Editing practice");
  assert.equal(exercise.group, "Photo and film");
  assert.equal(exercise.minutes, 15);
});

test("an unknown exercise id does not resolve, so the page shows not found", () => {
  for (const id of ["", "studio-photo-edit", "STUDIO-PHOTO-EDITING", "studio-photo-editing/"]) {
    assert.equal(findExercise(id), undefined, `"${id}"`);
  }
});

test("the editing exercise accepts a photo but is not a photo-only task", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  assert.equal(exercise.input, "either");
  assert.equal(exercise.private, undefined);
});

test("the back link returns to the photo studio page", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  assert.deepEqual(exercise.back, { href: "/create/studio/photo", label: "Photo and film" });
});

test("the editing exercise does not send the remembered Field to the AI", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  assert.ok(!exercise.usesField, "usesField is off, so the runner sends an empty field");
  assert.ok(exercise.challenge.includes("Ignore the Field value"));
  assert.ok(exercise.coach.includes("Ignore the Field value"));
});

test("the coach is told it cannot see or hear the work beyond text and a photo", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  assert.ok(exercise.coach.includes("You cannot hear or watch the work"));
});

test("every ready-made editing task is distinct, non-blank and about an edit", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  assert.ok(exercise.starters.length >= 5, "at least 5 starters");
  assert.equal(new Set(exercise.starters).size, exercise.starters.length, "no duplicates");
  for (const starter of exercise.starters) {
    assert.ok(starter.trim().length > 0, "not blank");
    assert.match(starter, /crop|edit|cut|black and white|reorder/i, starter);
  }
});

test("the placeholder asks what was changed and why", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  assert.equal(exercise.placeholder, "What did you change and why?");
});

test("an editing attempt is saved for one user and is not visible to another", async () => {
  await updateAttempts("edit-owner-a", () => [attempt("edit-1", ID, "2026-05-01T10:00:00.000Z")]);
  const owner = await readAttempts("edit-owner-a");
  const other = await readAttempts("edit-owner-b");
  assert.deepEqual(owner.map((item) => item.id), ["edit-1"]);
  assert.deepEqual(other, []);
});

test("attempts for other exercises are filtered out of the editing history", async () => {
  await updateAttempts("edit-mixed", () => [
    attempt("edit-2", ID, "2026-05-03T10:00:00.000Z"),
    attempt("story-1", "studio-photo-story", "2026-05-02T10:00:00.000Z"),
    attempt("edit-3", ID, "2026-05-01T10:00:00.000Z"),
  ]);
  const history = (await readAttempts("edit-mixed")).filter((item) => item.exerciseId === ID);
  assert.deepEqual(history.map((item) => item.id), ["edit-2", "edit-3"]);
});

test("a saved editing attempt keeps the studio app and its feedback", () => {
  const list = normalizeAttempts([
    attempt("ok", ID, "2026-05-01T10:00:00.000Z", {
      feedback: { strength: "Clear crop.", improve: "", nextStep: "Try a second crop.", example: "" },
    }),
    { id: "bad", exerciseId: ID, app: "photo", createdAt: "2026-05-02T10:00:00.000Z" },
    { id: "no-date", exerciseId: ID, app: "studio" },
  ]);
  assert.deepEqual(list.map((item) => item.id), ["ok"]);
  assert.equal(list[0].app, "studio");
  assert.equal(list[0].feedback?.strength, "Clear crop.");
});

test("a response longer than the limit is cut to the limit when read back", () => {
  const list = normalizeAttempts([attempt("long", ID, "2026-05-01T10:00:00.000Z", { response: "x".repeat(9000) })]);
  assert.equal(list[0].response.length, 8000);
});
