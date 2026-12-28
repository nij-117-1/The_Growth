/**
 * Run from webui/:
 * node -e "require('jiti')(process.cwd(),{alias:{'@':process.cwd()+'/src'}})('./src/features/navigation/lib/area-links.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { AREA_LINKS, groupAreas, isAreaCurrent, visibleAreaLinks, type AreaLink } from "./area-links";

test("the More menu groups keep their first-seen order and hide nothing", () => {
  const overflow = AREA_LINKS.filter((link) => !link.primary && !link.adminOnly);
  const groups = groupAreas(overflow);
  assert.deepEqual(
    groups.map((group) => group.name),
    ["Growth", "Tools", "Work"],
  );
  assert.equal(groups.reduce((count, group) => count + group.links.length, 0), overflow.length);
});

test("an area without a group falls under More", () => {
  const loose: AreaLink = { key: "x", label: "X", href: "/x", icon: AREA_LINKS[0].icon, prefixes: ["/x"] };
  assert.deepEqual(groupAreas([loose]).map((group) => group.name), ["More"]);
});

test("Admin only shows for admins, and the most specific area is current", () => {
  assert.ok(!visibleAreaLinks(false).some((link) => link.key === "admin"));
  assert.ok(visibleAreaLinks(true).some((link) => link.key === "admin"));
  const tasks = AREA_LINKS.find((link) => link.key === "tasks")!;
  const promise = AREA_LINKS.find((link) => link.key === "promise-land")!;
  assert.equal(isAreaCurrent("/tasks/promise-land", promise), true);
  assert.equal(isAreaCurrent("/tasks/promise-land", tasks), false);
});
