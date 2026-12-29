/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/writing-studio.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { COMMON_TOOLS, commonId, studioExercises } from "./exercises";
import { BROWSER_TOOLS, findStudio } from "./studios";

const WRITING = "writing";

test("the writing studio lists at least five of each item, all distinct", () => {
  const studio = findStudio(WRITING);
  assert.ok(studio, "writing studio exists");
  const lists = { techniques: studio.techniques, drills: studio.drills, masters: studio.masters, projects: studio.projects };
  for (const [name, items] of Object.entries(lists)) {
    assert.ok(items.length >= 5, `${name} has ${items.length} items`);
    assert.equal(new Set(items).size, items.length, `${name} has duplicates`);
    for (const item of items) assert.ok(item.trim().length > 0, `${name} has a blank item`);
  }
});

test("the writing page shows four own tools, all text-only and linked back to writing", () => {
  // Mirrors the page: own tools are browser tools for the studio plus non-common studio exercises.
  const commonIds = new Set(COMMON_TOOLS.map((tool) => commonId(WRITING, tool.key)));
  const own = studioExercises.filter((exercise) => exercise.id.startsWith(`studio-${WRITING}-`) && !commonIds.has(exercise.id));
  assert.equal(BROWSER_TOOLS.filter((tool) => tool.studio === WRITING).length, 0);
  assert.deepEqual(
    own.map((exercise) => exercise.title),
    ["Story builder", "Character maker", "Poetry workshop", "Dialogue practice"],
  );
  for (const exercise of own) {
    assert.equal(exercise.input, "text", exercise.id);
    assert.deepEqual(exercise.back, { href: "/create/studio/writing", label: "Writing" }, exercise.id);
    assert.ok(exercise.starters.length >= 5, exercise.id);
  }
});

test("writing tools never ask for a photo, since the studio takes text only", () => {
  const writing = studioExercises.filter((exercise) => exercise.id.startsWith(`studio-${WRITING}-`));
  assert.equal(writing.length, 4 + COMMON_TOOLS.length);
  for (const exercise of writing) {
    assert.equal(exercise.input, "text", exercise.id);
    assert.doesNotMatch(exercise.placeholder ?? "", /photo|picture|image/i, exercise.id);
  }
});

test("writing common tools use the writing studio's own lists", () => {
  const studio = findStudio(WRITING);
  assert.ok(studio);
  const drill = studioExercises.find((exercise) => exercise.id === commonId(WRITING, "drill"));
  assert.deepEqual(drill?.starters, studio.drills);
  const project = studioExercises.find((exercise) => exercise.id === commonId(WRITING, "project"));
  assert.deepEqual(project?.starters, studio.projects.map((p) => `Make this: ${p}`));
  const learn = studioExercises.find((exercise) => exercise.id === commonId(WRITING, "learn"));
  assert.equal(learn?.starters.length, studio.techniques.length);
});
