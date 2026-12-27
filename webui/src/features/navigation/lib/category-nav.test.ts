/**
 * Run from webui/:
 * node -e "require('jiti')(process.cwd(),{alias:{'@':process.cwd()+'/src'}})('./src/features/navigation/lib/category-nav.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { APP_CATEGORIES, APP_PLACES } from "./app-categories";
import { categoryArea, categoryOf, locatePage } from "./category-nav";

test("a page shows its category, whatever folder it sits in", () => {
  const cases: [string, string | null][] = [
    ["/practice/theoretical", "Test yourself"],
    ["/practice/puzzle", "Think"],
    ["/gym/think/codes/signals", "Think"],
    ["/gym/think/numbers", "Think"],
    ["/communicate/everyday-talk", "Communicate"],
    ["/gym/feel/check-in", "Wellbeing"],
    ["/learning/motivation/quote", "Wellbeing"],
    ["/learning/memory-quiz", "Remember"],
    ["/linguistic/language-profiles", "Language"],
    ["/money/budget", "Work and money"],
    ["/path/mastery", null],
    ["/tasks/reminders", null],
    ["/practice", null],
    ["/admin/users", null],
  ];
  assert.deepEqual(cases.map(([path]) => [path, categoryOf(path)]), cases);
});

test("every listed app is a link in its own category's sidebar", () => {
  const missing: string[] = [];
  for (const [href, place] of APP_PLACES) {
    const area = categoryArea(href);
    if (categoryOf(href) === null) continue;
    assert.equal(area?.title, place.category, href);
    if (!area?.groups.some((group) => group.items.some((item) => item.href === href))) missing.push(href);
  }
  assert.deepEqual(missing, []);
});

test("every category has a sidebar, and detail pages keep their app marked", () => {
  for (const { title } of APP_CATEGORIES) {
    const first = [...APP_PLACES].find(([href, place]) => place.category === title && categoryOf(href));
    assert.ok(categoryArea(first![0])?.groups.length, title);
  }
  assert.equal(locatePage("/communicate/confidence-builder/new", false).item?.href, "/communicate/confidence-builder");
});
