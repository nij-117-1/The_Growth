/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/design-layout.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { findExercise } from "../catalog";

// Route: /gym/x/studio-design-layout (src/app/(authenticated)/gym/x/[id]/page.tsx).
// The page looks the id up with findExercise and calls notFound() when it is missing.

const ID = "studio-design-layout";

test("the route id resolves to the Layout and type trainer exercise", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise, "exercise should be found");
  assert.equal(exercise.id, ID);
  assert.equal(exercise.app, "studio");
  assert.equal(exercise.group, "Design");
  assert.equal(exercise.title, "Layout and type trainer");
  assert.equal(exercise.input, "either", "accepts typed text or a photo of the layout");
  assert.equal(exercise.usesField, undefined, "does not ask for a field");
  assert.equal(exercise.private, undefined, "is not personal content");
});

test("the layout exercise links back to the Design studio", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  assert.deepEqual(exercise.back, { href: "/create/studio/design", label: "Design" });
});

test("the layout exercise has its screen copy, AI instructions and placeholder", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  for (const [key, text] of Object.entries({
    blurb: exercise.blurb,
    challenge: exercise.challenge,
    coach: exercise.coach,
    placeholder: exercise.placeholder,
  })) {
    assert.ok(text.trim().length > 0, `${key} must not be empty`);
  }
  assert.ok(exercise.minutes > 0);
});

test("the layout starters work without AI: at least five, each non-empty and within the prompt limit", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise);
  assert.ok(exercise.starters.length >= 5, `expected 5+, got ${exercise.starters.length}`);
  for (const starter of exercise.starters) {
    assert.ok(starter.trim().length > 0);
    assert.ok(starter.length <= 2000, `starter too long: ${starter.length}`);
  }
  assert.equal(new Set(exercise.starters).size, exercise.starters.length, "starters should be distinct");
});

test("ids that are not exercises do not resolve, so the page shows not found", () => {
  for (const bad of ["", "studio-design-layout ", "Studio-Design-Layout", "studio-design-layout/", "studio-design-missing"]) {
    assert.equal(findExercise(bad), undefined, `"${bad}" should not match`);
  }
});
