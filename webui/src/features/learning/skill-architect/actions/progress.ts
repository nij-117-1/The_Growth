// src/features/learning/skill-architect/actions/progress.ts
/**
 * Server Actions for tracking progress on a saved skill tree: ticking root
 * skills off, and asking the model for an update from a progress note. The
 * owner is always taken from the authenticated session.
 */
"use server";

import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getTree, saveTree } from "../lib/db";
import { reconcileCompleted, applyProgressUpdate } from "../lib/progress";
import { runProgressUpdate } from "../lib/progress-model";
import { PROGRESS_NOTE_MAX, PROGRESS_NOTE_MIN, type SkillArchitectTree } from "../types";

function now(): string {
  return new Date().toISOString();
}

async function loadOwnedTree(id: string): Promise<SkillArchitectTree> {
  const identity = await validateIdentity();
  const tree = await getTree(id, identity.username);
  if (!tree) throw new Error("Skill tree not found.");
  return tree;
}

/** Replaces the finished-skill list. Unknown skill names are dropped by reconcileCompleted. */
export async function setCompletedSkillsAction(id: string, completed: string[]): Promise<SkillArchitectTree> {
  const tree = await loadOwnedTree(id);
  const cleaned = completed.filter((skill): skill is string => typeof skill === "string");
  const updated: SkillArchitectTree = {
    ...tree,
    completed_skills: reconcileCompleted(cleaned, tree.response.skill_tree_levels),
    updated_at: now(),
  };
  await saveTree(updated);
  revalidatePath(`/learning/skill-architect/${id}`);
  return updated;
}

/** Sends the learner's progress note to the model and saves the adjusted tree. */
export async function updateSkillProgressAction(id: string, progressNote: string): Promise<SkillArchitectTree> {
  const note = progressNote.trim();
  if (note.length < PROGRESS_NOTE_MIN || note.length > PROGRESS_NOTE_MAX) {
    throw new Error(`Progress note must be ${PROGRESS_NOTE_MIN}–${PROGRESS_NOTE_MAX} characters.`);
  }
  const tree = await loadOwnedTree(id);
  const update = await runProgressUpdate(tree, note);
  const updated = applyProgressUpdate(tree, update, note, now());
  await saveTree(updated);
  revalidatePath(`/learning/skill-architect/${id}`);
  return updated;
}
