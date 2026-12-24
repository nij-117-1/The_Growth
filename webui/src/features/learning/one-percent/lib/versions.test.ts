// src/features/learning/one-percent/lib/versions.test.ts
/**
 * Plain-Node checks for plan versions. Run from webui/:
 *   node -e "require('jiti')(process.cwd())('./src/features/learning/one-percent/lib/versions.test.ts')"
 */
import assert from "node:assert/strict";
import { MAX_VERSIONS, type PlanBody, type PlanVersion } from "../types";
import {
  addVersion,
  changedSections,
  currentPlan,
  findVersion,
  makeVersion,
  mergeSections,
} from "./versions";

function plan(tag: string): PlanBody {
  return {
    top_practice: `${tag} practice`,
    key_skills: `${tag} skills`,
    check_yourself: `${tag} check`,
    four_week_plan: `${tag} weeks`,
    daily_action: `${tag} daily`,
    traps: `${tag} traps`,
    progress_evidence: `${tag} evidence`,
  };
}

function version(n: number): PlanVersion {
  return makeVersion(`v${n}`, plan(`p${n}`), "generated", `2026-01-01T00:00:${String(n).padStart(2, "0")}.000Z`);
}

// Newest first, and the current plan is the newest one.
{
  let versions: PlanVersion[] = [];
  versions = addVersion(versions, version(1));
  versions = addVersion(versions, version(2));
  assert.equal(versions[0].id, "v2");
  assert.equal(currentPlan(versions)?.top_practice, "p2 practice");
  assert.equal(currentPlan([]), null);
}

// Only the newest MAX_VERSIONS are kept.
{
  let versions: PlanVersion[] = [];
  for (let n = 1; n <= MAX_VERSIONS + 2; n++) versions = addVersion(versions, version(n));
  assert.equal(versions.length, MAX_VERSIONS);
  assert.equal(versions[0].id, `v${MAX_VERSIONS + 2}`);
  assert.equal(versions[versions.length - 1].id, "v3");
  assert.equal(findVersion(versions, "v1"), null);
  assert.equal(findVersion(versions, "v3")?.id, "v3");
}

// Merging replaces only the sections given, and trims them.
{
  const base = plan("base");
  const merged = mergeSections(base, { traps: "  New traps  " });
  assert.equal(merged.traps, "New traps");
  assert.equal(merged.top_practice, base.top_practice);
  assert.deepEqual(changedSections(base, merged), ["traps"]);
}

// Unchanged text, even with extra spaces, is not reported as changed.
{
  const base = plan("base");
  assert.deepEqual(changedSections(base, { daily_action: `${base.daily_action} ` }), []);
  assert.deepEqual(changedSections(base, {}), []);
}

console.log("versions.test.ts: all checks passed");
