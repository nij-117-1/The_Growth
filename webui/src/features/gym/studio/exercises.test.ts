import { test } from "node:test";
import assert from "node:assert/strict";
import { studioExercises, COMMON_TOOLS, commonId } from "./exercises";
import { ALL_STUDIOS, BROWSER_TOOLS, findStudio } from "./studios";

test("exercises are well formed", () => {
  const ids = studioExercises.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const e of studioExercises) {
    assert.match(e.id, /^studio-[a-z-]+$/);
    assert.equal(e.app, "studio");
    assert.ok(e.starters.length >= 5, e.id);
    assert.ok(e.starters.every((s) => s.trim().length > 0 && s.length <= 2000), e.id);
    assert.ok(e.title && e.blurb && e.group && e.challenge && e.coach, e.id);
  }
});

test("every studio has the five common tools; only any-field asks for the field", () => {
  for (const studio of ALL_STUDIOS) {
    for (const tool of COMMON_TOOLS) {
      const found = studioExercises.find((e) => e.id === commonId(studio.slug, tool.key));
      assert.ok(found, studio.slug);
      assert.equal(found.usesField, studio.slug === "any");
    }
  }
  assert.ok(BROWSER_TOOLS.every((tool) => findStudio(tool.studio)));
});
