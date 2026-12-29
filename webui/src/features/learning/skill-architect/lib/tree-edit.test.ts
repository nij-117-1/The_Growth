/**
 * Local edits to a saved skill tree: rename, add and remove root skills, and the rules around
 * duplicate names, unknown levels and finished skills.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SkillArchitectTree, StoredSkillTreeLevel } from "../types";
import { addRootSkill, removeRootSkill, renameRootSkill } from "./tree-edit";

const NOW = "2026-03-01T10:00:00.000Z";

function level(name: string, skills: Array<[id: string, title: string]>): StoredSkillTreeLevel {
  return {
    level_name: name,
    root_skills: skills.map(([, title]) => title),
    root_skill_ids: skills.map(([id]) => id),
    how_it_works: "Practise little and often.",
    proof_of_mastery: "Solve five examples unaided.",
    unlock_condition: "Finish the level above.",
  };
}

function sampleTree(completed: string[] = []): SkillArchitectTree {
  return {
    id: "tree-1",
    owner: "maya",
    topic: "Chess",
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    response: {
      core_philosophy: "",
      critical_bottleneck: "",
      strategic_navigation: "",
      skill_tree_levels: [
        level("Beginner", [
          ["s1", "Rook"],
          ["s2", "Pawns"],
        ]),
        level("Intermediate", [["s3", "Forks"]]),
      ],
    },
    completed_skills: completed,
  } as unknown as SkillArchitectTree;
}

const names = (tree: SkillArchitectTree, levelIndex: number) => tree.response.skill_tree_levels[levelIndex].root_skills;

describe("renameRootSkill", () => {
  it("renames a skill in place and keeps its id and done mark", () => {
    const next = renameRootSkill(sampleTree(["s1"]), "s1", "Rook endings", NOW);
    assert.deepEqual(names(next, 0), ["Rook endings", "Pawns"]);
    assert.deepEqual(next.response.skill_tree_levels[0].root_skill_ids, ["s1", "s2"]);
    assert.deepEqual(next.completed_skills, ["s1"]);
    assert.equal(next.updated_at, NOW);
  });

  it("allows a skill to keep its own name, ignoring case and punctuation", () => {
    const next = renameRootSkill(sampleTree(), "s2", "  PAWNS. ", NOW);
    assert.deepEqual(names(next, 0), ["Rook", "PAWNS."]);
    assert.deepEqual(next.response.skill_tree_levels[0].root_skill_ids, ["s1", "s2"]);
  });

  const rejected: Array<{ name: string; skillId: string; newName: string; message: RegExp }> = [
    { name: "a name another skill already uses", skillId: "s2", newName: "  rook. ", message: /already exists/ },
    { name: "a name used on another level", skillId: "s1", newName: "forks!", message: /already exists/ },
    { name: "an unknown skill id", skillId: "nope", newName: "Queen", message: /no longer in the tree/ },
    { name: "a blank name", skillId: "s1", newName: "   ", message: /./ },
  ];
  for (const { name, skillId, newName, message } of rejected) {
    it(`refuses ${name}`, () => {
      assert.throws(() => renameRootSkill(sampleTree(), skillId, newName, NOW), message);
    });
  }
});

describe("addRootSkill", () => {
  it("appends a new skill to the chosen level with a fresh id", () => {
    const next = addRootSkill(sampleTree(), 1, "Endgames", NOW);
    assert.deepEqual(names(next, 1), ["Forks", "Endgames"]);
    const ids = next.response.skill_tree_levels[1].root_skill_ids ?? [];
    assert.equal(ids.length, 2);
    assert.equal(ids[0], "s3");
    assert.ok(ids[1] && ids[1] !== "s3");
  });

  it("refuses a level index that is out of range or not a whole number", () => {
    for (const index of [-1, 2, 1.5, Number.NaN]) {
      assert.throws(() => addRootSkill(sampleTree(), index, "Queen", NOW), /That level is no longer in the tree/);
    }
  });

  it("refuses a name that repeats a skill elsewhere in the tree", () => {
    assert.throws(() => addRootSkill(sampleTree(), 0, "  forks ", NOW), /already exists/);
  });
});

describe("removeRootSkill", () => {
  it("removes an unfinished skill and leaves the others in place", () => {
    const next = removeRootSkill(sampleTree(), "s1", false, NOW);
    assert.deepEqual(names(next, 0), ["Pawns"]);
    assert.deepEqual(next.response.skill_tree_levels[0].root_skill_ids, ["s2"]);
  });

  it("refuses to remove a finished skill unless the learner confirmed", () => {
    assert.throws(() => removeRootSkill(sampleTree(["s1"]), "s1", false, NOW), /marked done/);
  });

  it("removes a finished skill and its done mark once confirmed", () => {
    const next = removeRootSkill(sampleTree(["s1", "s3"]), "s1", true, NOW);
    assert.deepEqual(names(next, 0), ["Pawns"]);
    assert.deepEqual(next.completed_skills, ["s3"]);
  });

  it("reports a skill that is no longer in the tree", () => {
    assert.throws(() => removeRootSkill(sampleTree(), "gone", false, NOW), /no longer in the tree/);
  });
});
