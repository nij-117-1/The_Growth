// Builds e2e/manifest.json from docs/APP_LISTER.md: one entry per unique route.
// Each entry gets its own spec file and its own test user, so parallel runs never share data.
// Run from test_setup/: node scripts/make-manifest.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
// test_setup/ sits inside The_Growth/, so the route list is two levels up.
const LISTER = path.resolve(here, "..", "..", "docs", "APP_LISTER.md");
const out = path.resolve(here, "..", "e2e", "manifest.json");

const text = readFileSync(LISTER, "utf8");
const routes = [...new Set([...text.matchAll(/`(\/[^`\s]*)`/g)].map((m) => m[1]))].sort();

/** "/learn/reader/[id]" -> "learn-reader-id"; "/" -> "home". */
export function slugOf(route) {
  const s = route
    .replace(/[\[\]\.]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  return s || "home";
}

// Usernames must match ^[A-Za-z0-9][A-Za-z0-9._-]{1,31}$, so they are short and numbered.
// Admin routes get an admin account; everything else gets a normal one.
const entries = routes.map((route, i) => {
  const slug = slugOf(route);
  const isAdminRoute = route === "/admin" || route.startsWith("/admin/");
  return {
    route,
    slug,
    specFile: `e2e/specs/${slug}.spec.ts`,
    user: `e2e${String(i + 1).padStart(3, "0")}${isAdminRoute ? "a" : ""}`,
    role: isAdminRoute ? "admin" : "user",
  };
});

const seen = new Set();
for (const e of entries) {
  if (seen.has(e.slug)) throw new Error(`slug collision: ${e.slug}`);
  seen.add(e.slug);
}

mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({ generatedFrom: "docs/APP_LISTER.md", count: entries.length, entries }, null, 2) + "\n");
console.log(`manifest: ${entries.length} routes -> ${out}`);
