/**
 * Category grouping for the Page Manager. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/masteradmin/admin/lib/group-pages.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { groupByCategory } from "./group-pages";

type P = { title: string; category: string };

test("groups pages under their category, with categories sorted A to Z", () => {
  const pages: P[] = [
    { title: "Zeta", category: "Writing" },
    { title: "Alpha", category: "Education" },
    { title: "Beta", category: "Writing" },
  ];
  const groups = groupByCategory(pages);
  assert.deepEqual(groups.map((g) => g.category), ["Education", "Writing"]);
  assert.deepEqual(groups[1].pages.map((p) => p.title), ["Zeta", "Beta"]);
});

test("keeps the input order inside each group", () => {
  const pages: P[] = [
    { title: "Apple", category: "Tools" },
    { title: "Banana", category: "Tools" },
    { title: "Cherry", category: "Tools" },
  ];
  assert.deepEqual(groupByCategory(pages)[0].pages.map((p) => p.title), ["Apple", "Banana", "Cherry"]);
});

test("empty input gives no groups", () => {
  assert.deepEqual(groupByCategory([]), []);
});

test("does not change the input array", () => {
  const pages: P[] = [{ title: "B", category: "X" }, { title: "A", category: "W" }];
  groupByCategory(pages);
  assert.deepEqual(pages.map((p) => p.category), ["X", "W"]);
});

test("every page appears in exactly one group", () => {
  const pages: P[] = [
    { title: "1", category: "A" },
    { title: "2", category: "B" },
    { title: "3", category: "A" },
  ];
  const total = groupByCategory(pages).reduce((sum, g) => sum + g.pages.length, 0);
  assert.equal(total, pages.length);
});
