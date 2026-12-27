/**
 * The catalogue against the real page list. Run from webui/:
 * node -e "require('jiti')(process.cwd(),{alias:{'@':process.cwd()+'/src'}})('./src/features/skill-workspace/lib/catalog.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { APP_PLACES, FOLDED_APPS, HIDDEN_APPS, OTHER_CATEGORY } from "../../navigation/lib/app-categories";
import { pages } from "../../pages/data/pages";
import { buildApps, byCategory, withReplacements } from "./catalog";
import { appKey } from "./items";

const all = buildApps(pages);
const { apps, byKey, replaced } = withReplacements(all, []);
const hrefs = new Set(all.map((app) => app.href));

test("every listed app exists and has a category", () => {
  assert.deepEqual([...APP_PLACES.keys()].filter((href) => !hrefs.has(href)), []);
  assert.deepEqual(apps.filter((app) => app.label === OTHER_CATEGORY).map((app) => app.href), []);
});

test("no two offered apps share a name", () => {
  const titles = apps.map((app) => app.title.toLowerCase());
  assert.deepEqual(titles.filter((title, i) => titles.indexOf(title) !== i), []);
});

test("folded and hidden apps are not offered, and saved keys still resolve", () => {
  const offered = new Set(apps.map((app) => app.href));
  for (const [child, parent] of Object.entries(FOLDED_APPS)) {
    assert.ok(!offered.has(child), child);
    assert.equal(byKey.get(appKey(child))?.href, parent, child);
    assert.ok(replaced.get(appKey(parent))?.includes(appKey(child)), child);
  }
  for (const href of HIDDEN_APPS) {
    assert.ok(!offered.has(href), href);
    if (hrefs.has(href)) assert.ok(byKey.has(appKey(href)), href);
  }
});

test("every offered app is in exactly one category card, in catalogue order", () => {
  const sections = byCategory(apps);
  assert.deepEqual(sections.map((section) => section.title), [...new Set(apps.map((app) => app.label))]);
  assert.deepEqual(sections.flatMap((section) => section.groups.flatMap((group) => group.apps)), apps);
  for (const section of sections) assert.equal(new Set(section.groups.map((group) => group.name)).size, section.groups.length);
});
