import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizePromises, skillTag, withSkillGoal, withSkillName } from "@/features/promise-land/lib/promises";
import type { PromiseItem } from "@/features/promise-land/types";

const NOW = new Date("2027-01-02T10:00:00.000Z");
const GUITAR = { id: "guitar", name: "Guitar" };

const other: PromiseItem = {
  id: "other",
  text: "Call Sam",
  description: "",
  kind: "promise",
  dueDate: null,
  completed: false,
  completedAt: null,
  createdAt: "2026-12-01T09:00:00.000Z",
  updatedAt: "2026-12-01T09:00:00.000Z",
};

test("a new skill goal is added as a goal tagged with the skill", () => {
  const [added, rest] = withSkillGoal([other], GUITAR, "  Play one song  ", NOW);
  assert.equal(added.text, "Play one song");
  assert.equal(added.kind, "goal");
  assert.equal(added.skillId, "guitar");
  assert.equal(added.tag, "Skill: Guitar");
  assert.equal(added.completed, false);
  assert.equal(rest, other);
});

test("changing the goal text updates the same item and reopens it", () => {
  const [first] = withSkillGoal([other], GUITAR, "Play one song", NOW);
  const done = { ...first, completed: true, completedAt: NOW.toISOString() };
  const updated = withSkillGoal([done, other], GUITAR, "Play two songs", NOW);
  assert.equal(updated.length, 2);
  assert.equal(updated[0].id, first.id);
  assert.equal(updated[0].text, "Play two songs");
  assert.equal(updated[0].completed, false);
  assert.equal(updated[0].completedAt, null);
});

test("saving the same goal again keeps it done", () => {
  const [first] = withSkillGoal([], GUITAR, "Play one song", NOW);
  const done = { ...first, completed: true, completedAt: NOW.toISOString() };
  const [again] = withSkillGoal([done], GUITAR, "Play one song", NOW);
  assert.equal(again.completed, true);
});

test("an empty goal removes only that skill's goal", () => {
  const [first] = withSkillGoal([other], GUITAR, "Play one song", NOW);
  const left = withSkillGoal([first, other], GUITAR, "   ", NOW);
  assert.deepEqual(left, [other]);
});

test("each skill keeps its own goal", () => {
  const [guitar] = withSkillGoal([], GUITAR, "Play one song", NOW);
  const [both] = withSkillGoal([guitar], { id: "french", name: "French" }, "Hold a chat", NOW);
  assert.equal(both.skillId, "french");
  assert.equal(both.tag, "Skill: French");
  assert.equal(withSkillGoal([both, guitar], GUITAR, "Play two", NOW).filter((item) => item.skillId === "guitar").length, 1);
});

test("renaming a skill renames its goal's tag only", () => {
  const [first] = withSkillGoal([other], GUITAR, "Play one song", NOW);
  const renamed = withSkillName([first, other], { id: "guitar", name: "Bass" }, NOW);
  assert.equal(renamed[0].tag, "Skill: Bass");
  assert.equal(renamed[1], other);
});

test("the tag is kept when stored items are read back, and absent on other items", () => {
  const [first] = withSkillGoal([], GUITAR, "Play one song", NOW);
  const [back, plain] = normalizePromises([first, other]);
  assert.equal(back.skillId, "guitar");
  assert.equal(back.tag, "Skill: Guitar");
  assert.equal("skillId" in plain, false);
  assert.equal("tag" in plain, false);
});

test("the tag is capped at 60 characters", () => {
  assert.equal(skillTag("x".repeat(100)).length, 60);
});
