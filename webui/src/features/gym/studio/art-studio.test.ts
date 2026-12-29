/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/art-studio.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { exercisesFor } from "../catalog";
import { COMMON_TOOLS, commonId, studioExercises } from "./exercises";
import { BROWSER_TOOLS, RELATED_TOOLS, findStudio } from "./studios";

const APP_DIR = path.join(process.cwd(), "src/app/(authenticated)");
const ART = "art";

/** The same filter the /create/studio/[studio] page uses for "Drawing and art tools". */
const artOwnExercises = () => {
  const commonIds = new Set(COMMON_TOOLS.map((tool) => commonId(ART, tool.key)));
  return exercisesFor("studio").filter((e) => e.id.startsWith(`studio-${ART}-`) && !commonIds.has(e.id));
};

test("the art studio resolves at /create/studio/art and is not the any-field studio", () => {
  const studio = findStudio(ART);
  assert.equal(studio?.name, "Drawing and art");
  assert.equal(studio?.photo, true, "art work can be sent as a photo for feedback");
});

test("art's own browser tools have pages under create/studio", () => {
  const artTools = BROWSER_TOOLS.filter((tool) => tool.studio === ART);
  assert.deepEqual(
    artTools.map((tool) => tool.slug),
    ["colour-trainer", "figure-timer"],
  );
  for (const tool of artTools) {
    assert.ok(existsSync(path.join(APP_DIR, "create/studio", tool.slug, "page.tsx")), `missing page for ${tool.slug}`);
  }
});

test("art's own exercise tools are the three studio-art drills, not the five common ones", () => {
  const own = artOwnExercises();
  assert.deepEqual(
    own.map((e) => e.id).sort(),
    ["studio-art-perspective", "studio-art-shapes", "studio-art-style"],
  );
  for (const e of own) {
    assert.equal(e.back?.href, "/create/studio/art", e.id);
    assert.equal(e.back?.label, "Drawing and art", e.id);
  }
});

test("every art common tool is in the catalogue, so its /gym/x link resolves", () => {
  const catalogueIds = new Set(exercisesFor("studio").map((e) => e.id));
  for (const tool of COMMON_TOOLS) {
    const id = commonId(ART, tool.key);
    assert.ok(catalogueIds.has(id), `missing from catalogue: ${id}`);
    const exercise = studioExercises.find((e) => e.id === id);
    assert.equal(Boolean(exercise?.usesField), false, `${id} must not ask for the field`);
  }
});

test("art's related tools point at pages that exist", () => {
  for (const tool of RELATED_TOOLS[ART] ?? []) {
    assert.ok(existsSync(path.join(APP_DIR, tool.href, "page.tsx")), `missing page for ${tool.href}`);
  }
});
