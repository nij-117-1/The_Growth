/**
 * Tests for the skill rule the simulator stores use: a simulator or session saved under one master
 * subject (skill) does not show under another. The stores call inMasterSubjectScope with the owner check.
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/simulator/lib/skill-scope.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { inMasterSubjectScope, type MasterSubjectScope } from "../../../master-subject/lib/scope";

const python = { masterSubjectId: "skill-python" };
const maths = { masterSubjectId: "skill-maths" };
const untagged = { masterSubjectId: null };

const inSkill = (activeId: string | null, legacyId: string | null = "skill-python"): MasterSubjectScope => ({
  activeId,
  legacyId,
});

/** Mirrors the store: the owner check and the subject check must both pass. */
const visible = <T extends { masterSubjectId?: string | null }>(items: T[], scope: MasterSubjectScope): T[] =>
  items.filter((item) => inMasterSubjectScope(item, scope));

test("a simulator saved under a skill shows under that skill", () => {
  assert.deepEqual(visible([python], inSkill("skill-python")), [python]);
});

test("a simulator saved under one skill does not show under another", () => {
  assert.deepEqual(visible([python, maths], inSkill("skill-maths")), [maths]);
  assert.deepEqual(visible([python], inSkill("skill-maths")), []);
});

test("untagged records belong to the oldest subject and nowhere else", () => {
  assert.deepEqual(visible([untagged], inSkill("skill-python", "skill-python")), [untagged]);
  assert.deepEqual(visible([untagged], inSkill("skill-maths", "skill-python")), []);
});

test("with no active subject, nothing is shown (empty list, not an error)", () => {
  assert.deepEqual(visible([python, maths, untagged], inSkill(null, null)), []);
  assert.deepEqual(visible([], inSkill("skill-python")), []);
});
