// src/features/learning/skill-architect/lib/progress.ts
/**
 * Progress helpers for a saved skill tree: ticking root skills off, counting
 * progress, and applying an AI progress update. Pure functions, no storage,
 * so they can be tested directly. Ported from the Android progress.ts.
 *
 * `completed_skills` holds skill ids (see skill-ids.ts), not names, so a rename
 * does not lose a done mark.
 */
import type {
  ProgressUpdateResult,
  SkillArchitectResponse,
  SkillArchitectTree,
  StoredSkillTreeLevel,
} from "../types";
import { allSkillIds, carrySkillIds, keepKnownIds, namesToIds } from "./skill-ids";

/** Keeps completed ids that still exist as a root skill, without duplicates. */
export function reconcileCompleted(completed: string[], levels: StoredSkillTreeLevel[]): string[] {
  return keepKnownIds(completed, levels);
}

export function levelProgress(level: StoredSkillTreeLevel, completed: string[]): { done: number; total: number } {
  const finished = new Set(completed);
  const ids = level.root_skill_ids ?? [];
  return {
    done: ids.filter((id) => finished.has(id)).length,
    total: level.root_skills.length,
  };
}

export function treeProgress(tree: SkillArchitectTree): { done: number; total: number } {
  const levels = tree.response.skill_tree_levels;
  return {
    done: reconcileCompleted(tree.completed_skills, levels).length,
    total: allSkillIds(levels).length,
  };
}

/** Puts back finished skills that a rewrite left out, on the same level (or the last one). */
function keepFinished(
  before: StoredSkillTreeLevel[],
  after: StoredSkillTreeLevel[],
  completed: string[],
): StoredSkillTreeLevel[] {
  if (after.length === 0) return after;
  const present = new Set(allSkillIds(after));
  const result = after.map((level) => ({
    ...level,
    root_skills: [...level.root_skills],
    root_skill_ids: [...(level.root_skill_ids ?? [])],
  }));
  before.forEach((level, levelIndex) => {
    level.root_skills.forEach((name, position) => {
      const id = level.root_skill_ids?.[position];
      if (!id || !completed.includes(id) || present.has(id)) return;
      const target = result[Math.min(levelIndex, result.length - 1)];
      target.root_skills.push(name);
      target.root_skill_ids.push(id);
    });
  });
  return result;
}

/** Index of the first level with an unfinished root skill, or -1 when everything is done. */
export function currentLevelIndex(levels: StoredSkillTreeLevel[], completed: string[]): number {
  return levels.findIndex((level) => {
    const { done, total } = levelProgress(level, completed);
    return done < total;
  });
}

/**
 * The first unfinished root skill in the current level, plus how many are left there.
 * Null when every root skill is done.
 */
export function nextRootSkill(
  levels: StoredSkillTreeLevel[],
  completed: string[],
): { skillId: string; name: string; left: number } | null {
  const index = currentLevelIndex(levels, completed);
  if (index < 0) return null;
  const level = levels[index];
  const ids = level.root_skill_ids ?? [];
  const open = level.root_skills
    .map((name, position) => ({ name, skillId: ids[position] ?? "" }))
    .filter((skill) => skill.skillId !== "" && !completed.includes(skill.skillId));
  if (open.length === 0) return null;
  return { skillId: open[0].skillId, name: open[0].name, left: open.length };
}

/** Applies an AI progress update. Matched skills keep their ids, so their done marks carry over. */
export function applyProgressUpdate(
  tree: SkillArchitectTree,
  update: ProgressUpdateResult,
  progressNote: string,
  now: string,
): SkillArchitectTree {
  const levels = keepFinished(
    tree.response.skill_tree_levels,
    carrySkillIds(tree.response.skill_tree_levels, update.skill_tree_levels),
    tree.completed_skills,
  );
  return {
    ...tree,
    response: { ...tree.response, skill_tree_levels: levels },
    // The learner's own ticks are always kept, so the model cannot un-finish or delete finished skills.
    completed_skills: reconcileCompleted(
      [...tree.completed_skills, ...namesToIds(update.completed_skills, levels)],
      levels,
    ),
    last_update: {
      progress_note: progressNote,
      summary: update.summary,
      next_steps: update.next_steps,
      created_at: now,
    },
    updated_at: now,
  };
}

/** Throws when the tree was saved after `snapshot` was read, so a stale result is not written over newer edits. */
export function assertUnchanged(current: SkillArchitectTree, snapshot: SkillArchitectTree): void {
  if (current.updated_at !== snapshot.updated_at) {
    throw new Error("The skill tree changed while this was running. Nothing was saved. Try again.");
  }
}

/** Rebuilds a tree from freshly generated levels. Done marks carry over to matched skills. */
export function applyRegeneration(
  tree: SkillArchitectTree,
  generated: SkillArchitectResponse,
  now: string,
  inputs?: SkillArchitectTree["inputs"],
): SkillArchitectTree {
  const levels = carrySkillIds(tree.response.skill_tree_levels, generated.skill_tree_levels);
  return {
    ...tree,
    response: { ...generated, skill_tree_levels: levels },
    completed_skills: reconcileCompleted(tree.completed_skills, levels),
    inputs: inputs ?? tree.inputs,
    updated_at: now,
  };
}
