/**
 * Run from webui/:
 * node -e "require('jiti')(process.cwd())('./src/features/dashboard-v2/lib/subskill-edit.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { SkillIndex } from "@/features/user-data/lib/skill-index";
import { cleanSubskillName, withArchived, withNewSubskill, withRenamed } from "./subskill-edit";

const skill: SkillIndex = {
  version: 1,
  id: "python",
  name: "Python",
  kind: "knowledge",
  archived: false,
  subskills: [
    { id: "functions", name: "Functions", archived: false, mergedInto: null },
    { id: "testing", name: "Testing", archived: true, mergedInto: null },
  ],
  createdAt: "2027-01-01T00:00:00.000Z",
  updatedAt: "2027-01-01T00:00:00.000Z",
};

test("names are trimmed and must be 1 to 80 characters", () => {
  assert.equal(cleanSubskillName("  Decorators  "), "Decorators");
  assert.equal(cleanSubskillName("   "), null);
  assert.equal(cleanSubskillName("x".repeat(81)), null);
  assert.equal(cleanSubskillName(42), null);
});

test("a new subskill cannot repeat an active name, in any case", () => {
  assert.throws(() => withNewSubskill(skill, "functions", "new-1"), /already exists/);
  assert.throws(() => withNewSubskill(skill, "FUNCTIONS", "new-1"), /already exists/);
});

test("an archived name can be reused", () => {
  const next = withNewSubskill(skill, "Testing", "new-2");
  assert.equal(next.subskills.length, 3);
  assert.equal(next.subskills[2].name, "Testing");
});

test("renaming keeps the id, and allows the same name for itself", () => {
  const next = withRenamed(skill, "functions", "Functions");
  assert.equal(next.subskills[0].id, "functions");
  assert.throws(() => withRenamed(withNewSubskill(skill, "Classes", "c"), "c", "functions"), /already exists/);
});

test("archive and bring back only change the flag", () => {
  const archived = withArchived(skill, "functions", true);
  assert.equal(archived.subskills[0].archived, true);
  assert.equal(withArchived(archived, "functions", false).subskills[0].archived, false);
});

test("an unknown subskill is refused", () => {
  assert.throws(() => withArchived(skill, "nope", true), /does not exist/);
  assert.throws(() => withRenamed(skill, "nope", "Other"), /does not exist/);
});
