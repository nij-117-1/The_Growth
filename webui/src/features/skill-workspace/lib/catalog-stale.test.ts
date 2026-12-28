/**
 * Stored page rows at addresses that moved, against the catalogue. Run from webui/:
 * node -e "require('jiti')(process.cwd(),{alias:{'@':process.cwd()+'/src'}})('./src/features/skill-workspace/lib/catalog-stale.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { APP_PLACES, MOVED_ADDRESSES, OTHER_CATEGORY } from "../../navigation/lib/app-categories";
import { pages } from "../../pages/data/pages";
import { buildApps, isStaleAddress, withReplacements } from "./catalog";

/** A row as an admin's stored page list keeps it: same title and category, the old address. */
const stale = (href: string, title: string) => ({ ...pages[0], id: `old-${href}`, href, title, category: "Practice" });

const storedRows = [
  stale("/practice/puzzle", "Puzzle Generator"),
  stale("/gym/think/bias", "Bias Trainer"),
  stale("/learning/projects?tool=ideas", "Project Suggestions"),
  stale("/learning/memory-revision/sets", "Saved revision sets"),
  stale("/dashboard/analytics", "Analytics Dashboard"),
];

test("stored rows at moved addresses are not offered twice", () => {
  const offered = withReplacements(buildApps([...pages, ...storedRows]), []).apps;
  const hrefs = offered.map((app) => app.href);
  for (const row of storedRows.slice(0, 4)) assert.ok(!hrefs.includes(row.href), row.href);
  assert.ok(!offered.some((app) => app.label === OTHER_CATEGORY), "no app should land under Other");
  const titles = offered.map((app) => app.title.toLowerCase());
  assert.deepEqual(titles.filter((title, i) => titles.indexOf(title) !== i), []);
});

test("dashboard sub-pages that do not exist are not offered", () => {
  const offered = withReplacements(buildApps([...pages, ...storedRows]), []).apps.map((app) => app.href);
  assert.ok(!offered.some((href) => href.startsWith("/dashboard")));
});

test("a stored row whose new address is not known is kept", () => {
  assert.equal(isStaleAddress("/practice/puzzle", () => false), false);
  assert.equal(isStaleAddress("/practice/puzzle", () => true), true);
  assert.equal(isStaleAddress("/tools/charts", () => true), true);
  assert.equal(isStaleAddress("/think/puzzle", () => true), false);
});

test("the moved list matches the permanent redirects in next.config.ts", () => {
  const config = readFileSync(path.join(process.cwd(), "next.config.ts"), "utf8");
  // Permanent redirects only, with or without the sub-route wildcard (the exact /money one has none).
  const found = [...config.matchAll(/source:\s*"([^"]+?)(?:\/:path\*)?",\s*destination:\s*"([^"]+?)(?:\/:path\*)?",\s*permanent:\s*true/g)].map((m) => `${m[1]} -> ${m[2]}`);
  const listed = MOVED_ADDRESSES.map(([from, to]) => `${from} -> ${to}`);
  assert.deepEqual([...listed].sort(), [...found].sort());
});

test("every moved address points at a listed address", () => {
  for (const [, to] of MOVED_ADDRESSES) {
    assert.ok([...APP_PLACES.keys()].some((href) => href === to || href.startsWith(`${to}/`) || href.startsWith(`${to}?`)), to);
  }
});
