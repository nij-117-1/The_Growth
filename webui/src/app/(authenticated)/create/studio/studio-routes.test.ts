/** Run from webui/: node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/app/(authenticated)/create/studio/studio-routes.test.ts')" */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { COMMON_TOOLS, commonId, studioExercises } from "@/features/gym/studio/exercises";
import { ALL_STUDIOS, ANY_STUDIO, BROWSER_TOOLS, STUDIOS, findStudio } from "@/features/gym/studio/studios";

const STUDIO_DIR = path.join(process.cwd(), "src/app/(authenticated)/create/studio");
const hasPage = (slug: string) => existsSync(path.join(STUDIO_DIR, slug, "page.tsx"));

test("the hub lists every studio and leaves out the any-field entry", () => {
  assert.ok(STUDIOS.length > 0);
  assert.ok(!STUDIOS.some((studio) => studio.slug === ANY_STUDIO));
  for (const studio of STUDIOS) assert.equal(findStudio(studio.slug)?.name, studio.name);
});

test("the any-field route resolves to its own studio", () => {
  assert.equal(findStudio(ANY_STUDIO)?.name, "Any other field");
});

test("every browser tool has its own page under create/studio", () => {
  for (const tool of BROWSER_TOOLS) {
    assert.ok(hasPage(tool.slug), `missing page for ${tool.slug}`);
    assert.ok(findStudio(tool.studio), `tool ${tool.slug} points at unknown studio ${tool.studio}`);
  }
});

test("every studio has the five common tools with real starter examples", () => {
  for (const studio of ALL_STUDIOS) {
    for (const tool of COMMON_TOOLS) {
      const exercise = studioExercises.find((item) => item.id === commonId(studio.slug, tool.key));
      assert.ok(exercise, `missing ${tool.key} for ${studio.slug}`);
      assert.ok(exercise.starters.length > 0, `no starters for ${exercise.id}`);
    }
  }
});

test("unknown or tool slugs do not resolve to a studio (the page returns not found)", () => {
  assert.equal(findStudio(""), undefined);
  assert.equal(findStudio("nope"), undefined);
  assert.equal(findStudio("colour-trainer"), undefined);
});
