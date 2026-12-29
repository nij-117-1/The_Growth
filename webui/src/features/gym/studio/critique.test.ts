/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/critique.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { EXERCISES, findExercise } from "../catalog";
import { readAttempts, updateAttempts } from "../lib/store";
import type { Attempt } from "../types";

// The Design critique route (/gym/x/studio-design-critique) renders this exercise in the shared runner.
// These tests cover what that screen receives and what it saves for this exercise.

const ID = "studio-design-critique";
const exercise = findExercise(ID);

const attempt = (id: string, owner: string, overrides: Partial<Attempt> = {}): Attempt => ({
  id,
  exerciseId: ID,
  app: "studio",
  field: "",
  prompt: "Critique a food package.",
  response: `${owner}: the colours are clear but the allergy note is too small.`,
  feedback: null,
  createdAt: "2026-06-10T09:00:00.000Z",
  updatedAt: "2026-06-10T09:00:00.000Z",
  ...overrides,
});

test("the critique route id resolves to one exercise filed under Design in the studio", () => {
  assert.ok(exercise, "exercise not found");
  assert.equal(exercise.id, ID);
  assert.equal(exercise.app, "studio");
  assert.equal(exercise.group, "Design");
  assert.equal(exercise.title, "Design critique");
  assert.equal(exercise.minutes, 10);
});

test("the critique id is unique across every app's exercises", () => {
  assert.equal(EXERCISES.filter((item) => item.id === ID).length, 1);
});

test("the critique accepts text or a photo, and asks for no field or stuck point", () => {
  assert.ok(exercise);
  assert.equal(exercise.input, "either");
  assert.equal(exercise.usesField, undefined);
  assert.equal(exercise.askStuck, undefined);
  assert.equal(exercise.private, undefined);
});

test("the critique links back to the Design studio, not the studio list", () => {
  assert.deepEqual(exercise?.back, { href: "/create/studio/design", label: "Design" });
});

test("the critique has at least five distinct starter tasks, each a critique of a real object", () => {
  assert.ok(exercise);
  assert.ok(exercise.starters.length >= 5, `expected 5+, got ${exercise.starters.length}`);
  assert.equal(new Set(exercise.starters).size, exercise.starters.length, "starters must be distinct");
  for (const starter of exercise.starters) {
    assert.match(starter, /^Critique /, starter);
    assert.ok(starter.trim().length > "Critique ".length, starter);
  }
});

test("the placeholder asks for what works, what fails and the change", () => {
  assert.ok(exercise);
  assert.equal(exercise.placeholder, "What works, what fails, and what would you change?");
});

test("the AI task keeps the field rule for a fixed studio and the safety note", () => {
  assert.ok(exercise);
  assert.match(exercise.challenge, /This is the Design studio\. Ignore the Field value unless it clearly belongs to Design\./);
  assert.match(exercise.challenge, /physical strain|electricity|tools, heat, blades/);
});

test("the AI coach is told it cannot see or hear the work, so it must not claim to", () => {
  assert.ok(exercise);
  assert.match(exercise.coach, /You only get text \(and maybe a photo\)\. You cannot hear or watch the work, so never claim you did\./);
  assert.match(exercise.coach, /This is the Design studio\./);
  assert.match(exercise.coach, /Check the critique is specific, tied to the user's goal and offers a change\./);
});

test("a critique attempt is saved and listed only for its owner", async () => {
  await updateAttempts("dana-critic", () => [attempt("c1", "dana")]);
  await updateAttempts("eve-critic", () => [attempt("c2", "eve", { createdAt: "2026-06-11T09:00:00.000Z" })]);

  const dana = (await readAttempts("dana-critic")).filter((item) => item.exerciseId === ID);
  const eve = (await readAttempts("eve-critic")).filter((item) => item.exerciseId === ID);
  assert.deepEqual(dana.map((item) => item.id), ["c1"]);
  assert.deepEqual(eve.map((item) => item.id), ["c2"]);
  assert.equal(dana[0].response.startsWith("dana:"), true);
});

test("a user with no critique attempts sees an empty list, not another user's", async () => {
  await updateAttempts("finn-critic", () => [attempt("f1", "finn")]);
  const other = (await readAttempts("gia-nobody")).filter((item) => item.exerciseId === ID);
  assert.deepEqual(other, []);
});
