// src/features/learning/skill-architect/lib/tree-edit.ts
/**
 * Local edits to a saved tree: rename a root skill, add one to a level, or remove one.
 * Pure functions that return the next tree. Throws Error with a user-facing message
 * when an edit is not allowed. The server actions save the result under the lock.
 */
import { SkillNameSchema, type SkillArchitectTree, type StoredSkillTreeLevel } from "../types";
import { newSkillId, normaliseSkillName } from "./skill-ids";
import { reconcileCompleted } from "./progress";

function cleanName(input: string): string {
  const parsed = SkillNameSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid skill name.");
  return parsed.data;
}

/** Throws when another skill in the tree already has this name (case and punctuation ignored). */
function assertUniqueName(levels: StoredSkillTreeLevel[], name: string, exceptId?: string): void {
  const key = normaliseSkillName(name);
  for (const level of levels) {
    level.root_skills.forEach((skill, position) => {
      const id = level.root_skill_ids?.[position];
      if (id !== exceptId && normaliseSkillName(skill) === key) {
        throw new Error(`A skill named "${skill}" already exists in this tree.`);
      }
    });
  }
}

function findSkill(levels: StoredSkillTreeLevel[], skillId: string): { levelIndex: number; position: number } {
  for (let levelIndex = 0; levelIndex < levels.length; levelIndex += 1) {
    const position = levels[levelIndex].root_skill_ids?.indexOf(skillId) ?? -1;
    if (position !== -1) return { levelIndex, position };
  }
  throw new Error("That skill is no longer in the tree. Refresh the page and try again.");
}

function withLevels(
  tree: SkillArchitectTree,
  levels: StoredSkillTreeLevel[],
  completed: string[],
  now: string,
): SkillArchitectTree {
  return {
    ...tree,
    response: { ...tree.response, skill_tree_levels: levels },
    completed_skills: reconcileCompleted(completed, levels),
    updated_at: now,
  };
}

export function renameRootSkill(tree: SkillArchitectTree, skillId: string, name: string, now: string): SkillArchitectTree {
  const next = cleanName(name);
  const levels = tree.response.skill_tree_levels;
  const { levelIndex, position } = findSkill(levels, skillId);
  assertUniqueName(levels, next, skillId);
  const nextLevels = levels.map((level, index) =>
    index === levelIndex
      ? { ...level, root_skills: level.root_skills.map((skill, pos) => (pos === position ? next : skill)) }
      : level,
  );
  return withLevels(tree, nextLevels, tree.completed_skills, now);
}

export function addRootSkill(tree: SkillArchitectTree, levelIndex: number, name: string, now: string): SkillArchitectTree {
  const next = cleanName(name);
  const levels = tree.response.skill_tree_levels;
  if (!Number.isInteger(levelIndex) || levelIndex < 0 || levelIndex >= levels.length) {
    throw new Error("That level is no longer in the tree. Refresh the page and try again.");
  }
  assertUniqueName(levels, next);
  const nextLevels = levels.map((level, index) =>
    index === levelIndex
      ? {
          ...level,
          root_skills: [...level.root_skills, next],
          root_skill_ids: [...(level.root_skill_ids ?? []), newSkillId()],
        }
      : level,
  );
  return withLevels(tree, nextLevels, tree.completed_skills, now);
}

/**
 * Removes a root skill and its done mark. A done skill is only removed when
 * `allowCompleted` is true, so the caller has to confirm first.
 */
export function removeRootSkill(
  tree: SkillArchitectTree,
  skillId: string,
  allowCompleted: boolean,
  now: string,
): SkillArchitectTree {
  const levels = tree.response.skill_tree_levels;
  const { levelIndex, position } = findSkill(levels, skillId);
  if (!allowCompleted && tree.completed_skills.includes(skillId)) {
    throw new Error("This skill is marked done. Confirm before removing it.");
  }
  const nextLevels = levels.map((level, index) =>
    index === levelIndex
      ? {
          ...level,
          root_skills: level.root_skills.filter((_, pos) => pos !== position),
          root_skill_ids: (level.root_skill_ids ?? []).filter((_, pos) => pos !== position),
        }
      : level,
  );
  return withLevels(
    tree,
    nextLevels,
    tree.completed_skills.filter((id) => id !== skillId),
    now,
  );
}
