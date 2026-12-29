/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/design.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { COMMON_TOOLS, commonId, studioExercises } from "./exercises";
import { BROWSER_TOOLS, RELATED_TOOLS, findStudio } from "./studios";

// The Design route (/create/studio/design) is served by the generic studio page.
// These tests cover the data that page builds its lists from.

const DESIGN = "design";
const isDesignOwn = (id: string) => id.startsWith(`studio-${DESIGN}-`);
const commonIds = new Set<string>(COMMON_TOOLS.map((tool) => commonId(DESIGN, tool.key)));

// Same filter as the page's "Design tools" list: own exercises, minus the five common tools.
const ownDesignExercises = () =>
  studioExercises.filter((exercise) => isDesignOwn(exercise.id) && !commonIds.has(exercise.id));

test("the design slug resolves to the Design studio with its page copy", () => {
  const studio = findStudio(DESIGN);
  assert.ok(studio);
  assert.equal(studio.name, "Design");
  assert.equal(studio.slug, DESIGN);
  assert.ok(studio.blurb.length > 0);
  assert.equal(studio.photo, true, "design work can be shown as a photo");
});

test("the design studio has at least five techniques, drills, masters and projects", () => {
  const studio = findStudio(DESIGN);
  assert.ok(studio);
  for (const list of [studio.techniques, studio.drills, studio.masters, studio.projects]) {
    assert.ok(list.length >= 5, `expected 5+, got ${list.length}`);
    assert.ok(list.every((item) => item.trim().length > 0));
  }
});

test("the design studio has no browser tools and no related tools", () => {
  assert.equal(BROWSER_TOOLS.filter((tool) => tool.studio === DESIGN).length, 0);
  assert.equal(RELATED_TOOLS[DESIGN], undefined);
});

test("design shows exactly its three own exercises, in catalogue order", () => {
  const ids = ownDesignExercises().map((exercise) => exercise.id);
  assert.deepEqual(ids, ["studio-design-layout", "studio-design-critique", "studio-design-redesign"]);
});

test("each own design exercise is a well-formed, text-or-either task", () => {
  const own = ownDesignExercises();
  assert.equal(own.length, 3);
  for (const exercise of own) {
    assert.equal(exercise.app, "studio", exercise.id);
    assert.equal(exercise.group, "Design", exercise.id);
    assert.ok(["text", "either"].includes(exercise.input), `${exercise.id} input ${exercise.input}`);
    assert.ok(exercise.minutes > 0, exercise.id);
    assert.ok(exercise.starters.length >= 5, exercise.id);
    assert.ok(exercise.title.trim().length > 0 && exercise.blurb.trim().length > 0, exercise.id);
    assert.ok(exercise.back, `${exercise.id} needs a back link`);
    assert.equal(exercise.back.href, "/create/studio/design", exercise.id);
    assert.equal(exercise.back.label, "Design", exercise.id);
    assert.equal(exercise.usesField, undefined, `${exercise.id} must not ask for a field`);
  }
});

test("the five common tools for design resolve and link back to the design studio", () => {
  for (const tool of COMMON_TOOLS) {
    const exercise = studioExercises.find((item) => item.id === commonId(DESIGN, tool.key));
    assert.ok(exercise, tool.key);
    assert.equal(exercise.group, "Design");
    assert.equal(exercise.back?.href, "/create/studio/design");
    assert.ok(exercise.starters.length >= 5, exercise.id);
  }
});

test("all design own and common exercises are filed under the Design group", () => {
  const designIds = studioExercises.filter((exercise) => isDesignOwn(exercise.id) || commonIds.has(exercise.id));
  assert.equal(designIds.length, 3 + COMMON_TOOLS.length);
  for (const exercise of designIds) assert.equal(exercise.group, "Design", exercise.id);
});

test("unknown design-like slugs do not resolve to a studio", () => {
  for (const bad of ["Design", "designs", "design/", "design-studio", " design"]) {
    assert.equal(findStudio(bad), undefined, `"${bad}" should not match`);
  }
});
