// src/features/skills-page/lib/skill-list.test.ts
/**
 * Tests for the /skills list rules. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/skills-page/lib/skill-list.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSkillList, limitNotice, skillCountLabel } from "./skill-list";
import { MAX_MASTER_SUBJECTS, type MasterSubjectView, type MasterSubjectsState } from "../../master-subject/types";

function skill(id: string): MasterSubjectView {
  return {
    id,
    name: `Skill ${id}`,
    description: "",
    kind: "knowledge",
    profile: {},
    updatedAt: "2026-12-30T00:00:00.000Z",
  };
}

function stateOf(ids: string[], activeId: string | null): MasterSubjectsState {
  return { subjects: ids.map(skill), activeId };
}

test("the skill in use is pulled out and the rest keep their order", () => {
  const list = buildSkillList(stateOf(["a", "b", "c"], "b"));
  assert.equal(list.inUse?.id, "b");
  assert.deepEqual(list.others.map((s) => s.id), ["a", "c"]);
  assert.equal(list.total, 3);
  assert.equal(list.needsChoice, false);
});

test("no active id means nothing is in use and a choice is needed", () => {
  const list = buildSkillList(stateOf(["a", "b"], null));
  assert.equal(list.inUse, null);
  assert.deepEqual(list.others.map((s) => s.id), ["a", "b"]);
  assert.equal(list.needsChoice, true);
});

test("an active id that no longer exists is treated as no skill in use", () => {
  const list = buildSkillList(stateOf(["a"], "gone"));
  assert.equal(list.inUse, null);
  assert.equal(list.needsChoice, true);
});

test("an empty list needs no choice and is not at the limit", () => {
  const list = buildSkillList(stateOf([], null));
  assert.equal(list.total, 0);
  assert.equal(list.needsChoice, false);
  assert.equal(list.atLimit, false);
  assert.deepEqual(list.others, []);
});

test("one skill in use leaves an empty others list", () => {
  const list = buildSkillList(stateOf(["a"], "a"));
  assert.equal(list.inUse?.id, "a");
  assert.deepEqual(list.others, []);
});

test("the limit flag turns on at the maximum", () => {
  const ids = Array.from({ length: MAX_MASTER_SUBJECTS }, (_, i) => `s${i}`);
  assert.equal(buildSkillList(stateOf(ids.slice(1), "s1")).atLimit, false);
  assert.equal(buildSkillList(stateOf(ids, "s0")).atLimit, true);
});

test("count labels use the singular for one", () => {
  assert.equal(skillCountLabel(0), "0 skills");
  assert.equal(skillCountLabel(1), "1 skill");
  assert.equal(skillCountLabel(7), "7 skills");
});

test("limit notice only appears at the maximum", () => {
  assert.equal(limitNotice(MAX_MASTER_SUBJECTS - 1), null);
  assert.match(limitNotice(MAX_MASTER_SUBJECTS) ?? "", /Delete one to add another/);
});
