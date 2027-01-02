/**
 * Run from webui/:
 * node -e "require('jiti')(process.cwd(),{alias:{'@':process.cwd()+'/src'}})('./src/features/navigation/lib/category-nav.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { APP_CATEGORIES, APP_PLACES } from "./app-categories";
import { categoryArea, categoryHref, categoryOf, locatePage } from "./category-nav";

test("a page shows its category, whatever folder it sits in", () => {
  const cases: [string, string | null][] = [
    ["/test-yourself/theoretical", "Test yourself"],
    ["/think/puzzle", "Think"],
    ["/think/session", "Think"],
    ["/think/bias", "Think"],
    ["/think/numbers", "Think"],
    ["/think/codes/signals", "Think"],
    ["/communicate/everyday-talk", "Communicate"],
    ["/personal/feel/check-in", "Personal"],
    ["/personal/motivation/quote", "Personal"],
    ["/remember/memory-quiz", "Remember"],
    ["/remember/memory/palace", "Remember"],
    ["/work/career/cv", "Work and money"],
    ["/work/interview", "Work and money"],
    ["/create/mixer", "Create"],
    ["/learn/roadmap", "Learn"],
    ["/learn/reader/abc", "Learn"],
    ["/learn/arxiv", "Learn"],
    ["/create/studio/metronome", "Create"],
    ["/create/story-sayer", "Create"],
    ["/linguistic/language-profiles", "Language"],
    ["/personal/budget", "Personal"],
    ["/test-yourself/mastery", "Test yourself"],
    ["/test-yourself/scores", "Test yourself"],
    ["/personal/brain-check-in", "Personal"],
    ["/test-yourself/mcq", "Test yourself"],
    ["/personal/body/sleep", "Personal"],
    ["/personal/notes", "Personal"],
    ["/personal/log", "Personal"],
    ["/personal/trip-checklist", "Personal"],
    ["/general/web-search", "General"],
    ["/general/rss/viewer", "General"],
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

test("Personal and General open their own dashboards, and keep their own sidebar there", () => {
  assert.equal(categoryHref("Personal"), "/personal");
  assert.equal(categoryHref("General"), "/general");
  assert.equal(categoryHref("Think"), "/think");
  assert.equal(categoryHref("Language"), "/linguistic");
  assert.equal(categoryHref("Work and money"), "/work");
  assert.equal(categoryHref("Organise"), "/organise");
  assert.equal(categoryHref("Nonexistent"), "/dashboard");
  assert.equal(categoryHref("Wellbeing"), "/wellbeing");
  assert.equal(categoryOf("/wellbeing"), "Wellbeing");
  assert.equal(categoryOf("/personal"), "Personal");
  assert.equal(categoryOf("/general"), "General");
});
