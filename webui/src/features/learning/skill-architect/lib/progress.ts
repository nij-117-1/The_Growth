// src/features/learning/skill-architect/lib/progress.ts
/**
 * Progress helpers for a saved skill tree: ticking root skills off, counting
 * progress, and applying an AI progress update. Pure functions, no storage,
 * so they can be tested directly. Ported from the Android progress.ts.
 */
import type { ProgressUpdateResult, SkillArchitectTree, SkillTreeLevel } from "../types";

export function allRootSkills(levels: SkillTreeLevel[]): string[] {
  return levels.flatMap((level) => level.root_skills);
}

/** Keeps completed entries that still exist as a root skill, without duplicates. */
export function reconcileCompleted(completed: string[], levels: SkillTreeLevel[]): string[] {
  const known = new Set(allRootSkills(levels));
  return [...new Set(completed)].filter((skill) => known.has(skill));
}

export function levelProgress(level: SkillTreeLevel, completed: string[]): { done: number; total: number } {
  const finished = new Set(completed);
  return {
    done: level.root_skills.filter((skill) => finished.has(skill)).length,
    total: level.root_skills.length,
  };
}

export function treeProgress(tree: SkillArchitectTree): { done: number; total: number } {
  const levels = tree.response.skill_tree_levels;
  return {
    done: reconcileCompleted(tree.completed_skills, levels).length,
    total: allRootSkills(levels).length,
  };
}

export function toggleSkill(tree: SkillArchitectTree, skill: string, now: string): SkillArchitectTree {
  const finished = tree.completed_skills.includes(skill);
  return {
    ...tree,
    completed_skills: finished
      ? tree.completed_skills.filter((item) => item !== skill)
      : [...tree.completed_skills, skill],
    updated_at: now,
  };
}

export function applyProgressUpdate(
  tree: SkillArchitectTree,
  update: ProgressUpdateResult,
  progressNote: string,
  now: string,
): SkillArchitectTree {
  return {
    ...tree,
    response: { ...tree.response, skill_tree_levels: update.skill_tree_levels },
    completed_skills: reconcileCompleted(update.completed_skills, update.skill_tree_levels),
    last_update: {
      progress_note: progressNote,
      summary: update.summary,
      next_steps: update.next_steps,
      created_at: now,
    },
    updated_at: now,
  };
}
