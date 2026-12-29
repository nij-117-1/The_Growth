/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/studios.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { ALL_STUDIOS, ANY_STUDIO, BROWSER_TOOLS, RELATED_TOOLS, STUDIOS, findStudio, studioForField } from "./studios";

test("studio slugs are unique, lower-case and never the any-field slug", () => {
  const slugs = ALL_STUDIOS.map((studio) => studio.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const slug of slugs) assert.match(slug, /^[a-z]+$/);
  assert.equal(STUDIOS.filter((studio) => studio.slug === ANY_STUDIO).length, 0);
  assert.equal(ALL_STUDIOS.length, STUDIOS.length + 1);
});

test("every related-tools key is a real studio slug", () => {
  for (const key of Object.keys(RELATED_TOOLS)) {
    assert.ok(findStudio(key), `related tools filed under unknown studio "${key}"`);
  }
});

test("related tools point at pages that exist in the app", () => {
  const appDir = path.join(process.cwd(), "src/app/(authenticated)");
  for (const tools of Object.values(RELATED_TOOLS)) {
    for (const tool of tools) {
      assert.ok(existsSync(path.join(appDir, tool.href, "page.tsx")), `missing page for ${tool.href}`);
    }
  }
});

test("each browser tool belongs to a studio and has a unique slug", () => {
  const slugs = BROWSER_TOOLS.map((tool) => tool.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const tool of BROWSER_TOOLS) {
    assert.ok(findStudio(tool.studio), `unknown studio ${tool.studio} for ${tool.slug}`);
    assert.notEqual(tool.slug, tool.studio, "a tool must not share a studio's own slug");
  }
});

test("findStudio resolves exact slugs only", () => {
  assert.equal(findStudio("music")?.name, "Music");
  assert.equal(findStudio("any")?.name, "Any other field");
  for (const bad of ["", "Music", " music", "musi", "music/"]) {
    assert.equal(findStudio(bad), undefined, `"${bad}" should not match`);
  }
});

test("a typed field maps to the music or art studio, or to none", () => {
  const cases: [field: string, expected: "music" | "art" | null][] = [
    ["", null],
    ["   ", null],
    ["chess", null],
    ["pottery", null],
    ["Ukulele", "music"],
    ["my piano lessons", "music"],
    ["Drums", "music"],
    ["sketching at the park", "art"],
    ["Oil PAINTING", "art"],
    ["smart phones", null],
    ["artisan bread", null],
    ["sing and paint", "music"],
  ];
  for (const [field, expected] of cases) {
    assert.equal(studioForField(field), expected, `field "${field}"`);
  }
});
