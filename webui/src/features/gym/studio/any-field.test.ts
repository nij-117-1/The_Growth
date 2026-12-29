/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/any-field.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { COMMON_TOOLS, commonId, studioExercises } from "./exercises";
import { ANY_STUDIO, findStudio, STUDIOS } from "./studios";

const ANY_RULE = "Fit everything to the person's Field. If the Field is empty, keep it general.";
const fixedRule = (name: string) => `This is the ${name} studio. Ignore the Field value unless it clearly belongs to ${name}.`;

const anyStudio = findStudio(ANY_STUDIO);

test("the any-field studio has a name, a blurb, a photo option and five real items per list", () => {
  assert.ok(anyStudio, "any-field studio is missing");
  assert.equal(anyStudio.name, "Any other field");
  assert.ok(anyStudio.blurb.length > 0);
  assert.equal(anyStudio.photo, true);
  for (const list of [anyStudio.techniques, anyStudio.drills, anyStudio.masters, anyStudio.projects]) {
    assert.equal(list.length, 5);
    for (const item of list) assert.ok(item.trim().length > 0, "empty item");
  }
});

test("the any-field studio is not one of the fixed studios shown on the hub", () => {
  assert.equal(STUDIOS.some((studio) => studio.slug === ANY_STUDIO), false);
});

test("each common tool of the any-field studio keeps its plain title, with no studio name added", () => {
  for (const tool of COMMON_TOOLS) {
    const exercise = studioExercises.find((item) => item.id === commonId(ANY_STUDIO, tool.key));
    assert.ok(exercise, tool.key);
    assert.equal(exercise.title, tool.title);
    assert.equal(exercise.group, "Any other field");
    assert.equal(exercise.usesField, true, exercise.id);
    assert.equal(exercise.back?.href, "/create/studio/any", exercise.id);
  }
});

test("the any-field starters come from its own lists, five per tool", () => {
  const cases: [string, readonly string[]][] = [
    ["learn", anyStudio!.techniques],
    ["drill", anyStudio!.drills],
    ["master", anyStudio!.masters],
    ["project", anyStudio!.projects],
  ];
  for (const [key, list] of cases) {
    const exercise = studioExercises.find((item) => item.id === commonId(ANY_STUDIO, key as (typeof COMMON_TOOLS)[number]["key"]));
    assert.ok(exercise, key);
    assert.equal(exercise.starters.length, list.length, key);
  }
  const feedback = studioExercises.find((item) => item.id === commonId(ANY_STUDIO, "feedback"));
  assert.equal(feedback?.starters.length, 5);
});

test("the any-field prompts tell the model to fit the field, and a fixed studio tells it to ignore the field", () => {
  const anyTools = studioExercises.filter((item) => item.group === "Any other field");
  assert.ok(anyTools.length === COMMON_TOOLS.length);
  for (const exercise of anyTools) {
    assert.ok(exercise.challenge.includes(ANY_RULE), `${exercise.id} challenge`);
    assert.ok(exercise.coach.includes(ANY_RULE), `${exercise.id} coach`);
  }
  for (const studio of STUDIOS) {
    const exercise = studioExercises.find((item) => item.id === commonId(studio.slug, "learn"));
    assert.ok(exercise, studio.slug);
    assert.ok(exercise.challenge.includes(fixedRule(studio.name)), studio.slug);
    assert.equal(exercise.challenge.includes(ANY_RULE), false, studio.slug);
    assert.equal(exercise.usesField ?? false, false, studio.slug);
  }
});

test("the any-field feedback tool accepts a photo, as the studio allows one", () => {
  const feedback = studioExercises.find((item) => item.id === commonId(ANY_STUDIO, "feedback"));
  assert.equal(feedback?.input, "either");
});
