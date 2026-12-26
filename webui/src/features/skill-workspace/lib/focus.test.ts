/** Run from webui/: node -e "require('jiti')(process.cwd())('./src/features/skill-workspace/lib/focus.test.ts')" */
import { test } from "node:test";
import assert from "node:assert/strict";
import { filterGroupsForFocus, pathOf } from "./focus";

const icon = (() => null) as never;
const groups = [
  { label: "Plan", items: [{ label: "Plan", href: "/learning/roadmap", icon }, { label: "Tasks", href: "/learning/tasks", icon }] },
  { label: "Learn", items: [{ label: "Explain", href: "/learning/explainer", icon }, { label: "Key Points", href: "/learning/key-points", icon }] },
] as Parameters<typeof filterGroupsForFocus>[0];

test("pathOf drops the query string", () => {
  assert.equal(pathOf("/learning/explainer?tool=feynman"), "/learning/explainer");
  assert.equal(pathOf("/gym"), "/gym");
});

test("only the skill's apps stay, matched by path", () => {
  const kept = filterGroupsForFocus(groups, ["/learning/explainer?tool=feynman", "/learning/roadmap"]);
  assert.deepEqual(kept.map((group) => group.items.map((item) => item.href)), [["/learning/roadmap"], ["/learning/explainer"]]);
});

test("groups with no skill app disappear", () => {
  assert.deepEqual(filterGroupsForFocus(groups, ["/gym"]), []);
});
