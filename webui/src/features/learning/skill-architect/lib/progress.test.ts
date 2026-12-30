/**
 * Progress rules for a saved skill tree: done counts, the current level, applying an AI update
 * without losing finished skills, the stale-save guard, regeneration, and loading older trees.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ProgressUpdateResult, SkillArchitectTree, StoredSkillTreeLevel } from "../types";
import { assertUnchanged, applyProgressUpdate, applyRegeneration, currentLevelIndex, levelProgress, nextRootSkill, treeProgress } from "./progress";
import { normalizeTree } from "./skill-ids";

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

function update(levels: Array<{ level_name: string; root_skills: string[] }>, summary = "Good progress."): ProgressUpdateResult {
  return {
    summary,
    skill_tree_levels: levels.map((l) => ({ ...level(l.level_name, []), root_skills: l.root_skills, root_skill_ids: undefined })),
    completed_skills: [],
    next_steps: "",
  } as unknown as ProgressUpdateResult;
}

describe("levelProgress and treeProgress", () => {
  it("counts finished skills on one level and ignores ids from elsewhere", () => {
    const tree = sampleTree();
    assert.deepEqual(levelProgress(tree.response.skill_tree_levels[0], ["s1", "s3"]), { done: 1, total: 2 });
  });

  it("counts a level with no ids as having nothing done", () => {
    const bare = { ...level("Bare", []), root_skills: ["A", "B"], root_skill_ids: undefined };
    assert.deepEqual(levelProgress(bare, ["s1"]), { done: 0, total: 2 });
  });

  const cases: Array<{ name: string; completed: string[]; done: number }> = [
    { name: "nothing finished", completed: [], done: 0 },
    { name: "one real and one unknown id", completed: ["s1", "gone"], done: 1 },
    { name: "a repeated id counts once", completed: ["s2", "s2"], done: 1 },
    { name: "everything finished", completed: ["s1", "s2", "s3"], done: 3 },
  ];
  for (const { name, completed, done } of cases) {
    it(`treeProgress: ${name}`, () => {
      assert.deepEqual(treeProgress(sampleTree(completed)), { done, total: 3 });
    });
  }
});

describe("currentLevelIndex", () => {
  it("points at the first level with an unfinished skill", () => {
    const levels = sampleTree().response.skill_tree_levels;
    assert.equal(currentLevelIndex(levels, ["s1"]), 0);
    assert.equal(currentLevelIndex(levels, ["s1", "s2"]), 1);
  });

  it("returns -1 when every skill is finished or there are no levels", () => {
    const levels = sampleTree().response.skill_tree_levels;
    assert.equal(currentLevelIndex(levels, ["s1", "s2", "s3"]), -1);
    assert.equal(currentLevelIndex([], []), -1);
  });
});

describe("nextRootSkill", () => {
  const levels = [
    level("Basics", [["a", "Open the board"], ["b", "Learn the knight"]]),
    level("Tactics", [["c", "Forks"]]),
  ];

  it("returns the first open skill of the current level and how many are left", () => {
    assert.deepEqual(nextRootSkill(levels, []), { skillId: "a", name: "Open the board", left: 2 });
    assert.deepEqual(nextRootSkill(levels, ["a"]), { skillId: "b", name: "Learn the knight", left: 1 });
  });

  it("moves to the next level once the current one is finished", () => {
    assert.deepEqual(nextRootSkill(levels, ["a", "b"]), { skillId: "c", name: "Forks", left: 1 });
  });

  it("returns null when every root skill is done", () => {
    assert.equal(nextRootSkill(levels, ["a", "b", "c"]), null);
  });

  it("ignores finished ids that no longer exist", () => {
    assert.deepEqual(nextRootSkill(levels, ["zzz"]), { skillId: "a", name: "Open the board", left: 2 });
  });
});

describe("applyProgressUpdate", () => {
  it("keeps the ids of matched skills, so done marks carry over a rewrite", () => {
    const next = applyProgressUpdate(
      sampleTree(["s1"]),
      update([
        { level_name: "Beginner", root_skills: ["rook", "Pawns"] },
        { level_name: "Intermediate", root_skills: ["Forks"] },
      ]),
      "I finished the rook lesson.",
      NOW,
    );
    assert.deepEqual(next.response.skill_tree_levels[0].root_skill_ids, ["s1", "s2"]);
    assert.deepEqual(next.completed_skills, ["s1"]);
    assert.equal(next.last_update?.progress_note, "I finished the rook lesson.");
    assert.equal(next.last_update?.summary, "Good progress.");
    assert.equal(next.updated_at, NOW);
  });

  it("puts back a finished skill the model left out", () => {
    const next = applyProgressUpdate(
      sampleTree(["s1"]),
      update([
        { level_name: "Beginner", root_skills: ["Pawns"] },
        { level_name: "Intermediate", root_skills: ["Forks"] },
      ]),
      "Progress note.",
      NOW,
    );
    const beginner = next.response.skill_tree_levels[0];
    assert.ok(beginner.root_skills.includes("Rook"));
    assert.ok(beginner.root_skill_ids?.includes("s1"));
    assert.ok(next.completed_skills.includes("s1"));
  });

  it("never un-finishes a skill, even when the update names none as finished", () => {
    const next = applyProgressUpdate(
      sampleTree(["s2"]),
      update([{ level_name: "Beginner", root_skills: ["Rook", "Pawns"] }]),
      "Note.",
      NOW,
    );
    assert.deepEqual(next.completed_skills, ["s2"]);
  });
});

describe("assertUnchanged", () => {
  it("passes when the tree has the same update time as the snapshot", () => {
    const tree = sampleTree();
    assert.doesNotThrow(() => assertUnchanged(tree, { ...tree }));
  });

  it("throws, and so blocks a write, when the tree was saved after the snapshot", () => {
    const snapshot = sampleTree();
    const changed = { ...snapshot, updated_at: "2026-02-02T00:00:00.000Z" };
    assert.throws(() => assertUnchanged(changed, snapshot), /changed while this was running/);
  });
});

describe("applyRegeneration", () => {
  it("carries done marks to matching skills and drops marks for skills that vanished", () => {
    const regenerated = {
      summary: "Fresh plan",
      skill_tree_levels: [level("Beginner", [["x", "Rook"]]), level("Intermediate", [["y", "Bishops"]])],
    } as unknown as Parameters<typeof applyRegeneration>[1];
    const next = applyRegeneration(sampleTree(["s1", "s2"]), regenerated, NOW);
    assert.equal(next.response.skill_tree_levels[0].root_skill_ids?.[0], "s1");
    assert.deepEqual(next.completed_skills, ["s1"]);
    assert.equal(next.updated_at, NOW);
  });
});

describe("normalizeTree", () => {
  it("turns name-based done entries into ids and drops entries that match nothing", () => {
    const tree = sampleTree(["Rook", "Ghost piece", "Rook", "s3"]);
    const normal = normalizeTree(tree);
    assert.deepEqual(normal.completed_skills, ["s1", "s3"]);
  });

  it("gives ids to a stored tree whose skills have none", () => {
    const tree = sampleTree();
    const bare = {
      ...tree,
      response: {
        ...tree.response,
        skill_tree_levels: tree.response.skill_tree_levels.map((l) => ({ ...l, root_skill_ids: undefined })),
      },
    } as unknown as SkillArchitectTree;
    const ids = normalizeTree(bare).response.skill_tree_levels[0].root_skill_ids ?? [];
    assert.equal(ids.length, 2);
    assert.ok(ids.every((id) => typeof id === "string" && id.length > 0));
    assert.notEqual(ids[0], ids[1]);
  });
});
