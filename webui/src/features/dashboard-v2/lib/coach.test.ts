/** Run like skill-page.test.ts. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { skillIndexSchema } from "@/features/user-data/lib/skill-index";
import { applyChange, coachOutput, normalizeCoach, toProposals } from "./coach-rules";
import { withLevel } from "./subskill-edit";

const skill = skillIndexSchema.parse({
  version: 1,
  id: "skill1",
  name: "Python",
  kind: "knowledge",
  createdAt: "2027-01-01",
  updatedAt: "2027-01-01",
  subskills: [
    { id: "a", name: "Functions" },
    { id: "b", name: "Classes", archived: true },
  ],
});
let n = 0;
const newId = () => `p${++n}`;
const changes = (list: unknown[]) => coachOutput.parse({ reply: "ok", changes: list }).changes;

test("keeps only changes that fit the skill, with real subskill ids", () => {
  const found = toProposals(
    changes([
      { action: "level", subskill: "s1", level: "hard", reason: "8 of 10 twice" },
      { action: "level", subskill: "S2", level: "easy" },
      { action: "level", subskill: "S1" },
      { action: "add", name: " functions " },
      { action: "add", name: "Decorators", level: "easy" },
      { action: "restore", subskill: "S2" },
      { action: "archive", subskill: "S9" },
    ]),
    skill,
    newId,
  );
  assert.deepEqual(
    found.map((item) => [item.action, "subskillId" in item ? item.subskillId : item.name]),
    [["level", "a"], ["add", "Decorators"], ["restore", "b"]],
  );
});

test("applies a level as the coach's, and adds with a level", () => {
  const leveled = applyChange(skill, { action: "level", subskillId: "a", from: "Functions", level: "hard" }, "x");
  assert.equal(leveled.subskills[0].stage, "hard");
  assert.equal(leveled.subskills[0].stageBy, "coach");
  const added = applyChange(skill, { action: "add", name: "Decorators", level: "easy" }, "c");
  assert.equal(added.subskills.at(-1)?.stage, "easy");
});

test("refuses a change for a subskill that is gone", () => {
  assert.throws(() => applyChange(skill, { action: "archive", subskillId: "zz", from: "Gone" }, "x"));
});

test("clearing a level removes it, and a bad stored level reads as none", () => {
  const cleared = withLevel(withLevel(skill, "a", "easy", "you"), "a", null, "you");
  assert.equal(cleared.subskills[0].stage, undefined);
  const bad = skillIndexSchema.parse({ ...skill, subskills: [{ id: "a", name: "Functions", stage: "huge" }] });
  assert.equal(bad.subskills[0].stage, undefined);
});

test("reads a damaged chat safely, and the coach starts off", () => {
  assert.deepEqual(normalizeCoach(null), { on: false, messages: [] });
  assert.equal(normalizeCoach({ on: true, messages: [{ nope: 1 }] }).messages.length, 0);
});
