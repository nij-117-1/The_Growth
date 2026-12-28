import assert from "node:assert/strict";
import { test } from "node:test";
import { coachId } from "./coach-id";
import { isAgentInSkill, isThreadInSkill, memoryId, setSelectedOnly, setSkill, setSkillOff } from "./skill-scope";

const python = { activeId: "python", legacyId: "spanish" };
const spanish = { activeId: "spanish", legacyId: "spanish" };

test("an agent turned off for one skill stays on in the others", () => {
  const off = setSkillOff({}, "a1", "python", true);
  assert.equal(isAgentInSkill("a1", "python", off), false);
  assert.equal(isAgentInSkill("a1", "spanish", off), true);
  assert.equal(isAgentInSkill("a1", "python", setSkillOff(off, "a1", "python", false)), true);
});

test("a coach is only in its own skill", () => {
  assert.equal(isAgentInSkill(coachId("python"), "python", {}), true);
  assert.equal(isAgentInSkill(coachId("python"), "spanish", {}), false);
});

test("chats stay in their skill, and older ones stay with the first skill", () => {
  assert.equal(isThreadInSkill("a1", "python", python), true);
  assert.equal(isThreadInSkill("a1", "python", spanish), false);
  assert.equal(isThreadInSkill("a1", undefined, spanish), true);
  assert.equal(isThreadInSkill("a1", undefined, python), false);
  assert.equal(isThreadInSkill(coachId("python"), undefined, python), true);
});

test("memory is separate per skill, except for coaches and the first skill", () => {
  assert.equal(memoryId("a1", "python", "spanish"), "a1@python");
  assert.equal(memoryId("a1", "spanish", "spanish"), "a1");
  assert.equal(memoryId("a1", null, null), "a1");
  assert.equal(memoryId(coachId("python"), "python", "spanish"), coachId("python"));
});

test("an agent limited to selected skills stays off in new ones", () => {
  const off = setSkillOff({}, "a1", "python", true);
  const limited = setSelectedOnly({ off, only: {} }, "a1", true, ["python", "spanish"]);
  assert.deepEqual(limited.only.a1, ["spanish"]);
  assert.equal(isAgentInSkill("a1", "chess", limited.off, limited.only), false);
  const added = setSkill(limited, "a1", "python", true);
  assert.equal(isAgentInSkill("a1", "python", added.off, added.only), true);
  const general = setSelectedOnly(added, "a1", false, []);
  assert.equal(isAgentInSkill("a1", "chess", general.off, general.only), true);
});
