// src/features/learning/skill-architect/actions/progress.ts
/**
 * Server Actions for tracking progress on a saved skill tree: ticking root
 * skills off, and asking the model for an update from a progress note. The
 * owner is always taken from the authenticated session.
 *
 * Each save is a read-modify-write under the tree's file lock (updateTree).
 * The model call in updateSkillProgressAction runs outside the lock, because
 * the lock waits at most LOCK_TIMEOUT_MS. The save then checks that the tree has
 * not changed since the model read it.
 */
"use server";

import { revalidatePath } from "next/cache";
import { recordLearning } from "@/features/learning/lib/activity";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getTree, updateTree } from "../lib/db";
import { reconcileCompleted, applyProgressUpdate, assertUnchanged } from "../lib/progress";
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

/** Replaces the done list. Ids that are no longer root skills are dropped by reconcileCompleted. */
export async function setCompletedSkillsAction(id: string, completed: string[]): Promise<SkillArchitectTree> {
  const identity = await validateIdentity();
  const cleaned = (Array.isArray(completed) ? completed : []).filter((skill): skill is string => typeof skill === "string");
  let before: string[] = [];
  const updated = await updateTree(id, identity.username, (tree) => {
    before = tree.completed_skills ?? [];
    return { ...tree, completed_skills: reconcileCompleted(cleaned, tree.response.skill_tree_levels), updated_at: now() };
  });
  const after = updated.completed_skills ?? [];
  for (const skill of after.filter((item) => !before.includes(item))) await recordLearning(identity.username, `skill-tree:${id}:${skill}`.slice(0, 180), "Skill tree step");
  for (const skill of before.filter((item) => !after.includes(item))) await recordLearning(identity.username, `skill-tree:${id}:${skill}`.slice(0, 180), "Skill tree step", false);
  revalidatePath(`/learning/skill-architect/${id}`);
  return updated;
}

/** Sends the learner's progress note to the model and saves the adjusted tree. */
export async function updateSkillProgressAction(id: string, progressNote: string): Promise<SkillArchitectTree> {
  const note = progressNote.trim();
  if (note.length < PROGRESS_NOTE_MIN || note.length > PROGRESS_NOTE_MAX) {
    throw new Error(`Progress note must be ${PROGRESS_NOTE_MIN}–${PROGRESS_NOTE_MAX} characters.`);
  }
  const snapshot = await loadOwnedTree(id);
  const update = await runProgressUpdate(snapshot, note);
  const updated = await updateTree(id, snapshot.owner, (current) => {
    assertUnchanged(current, snapshot);
    return applyProgressUpdate(current, update, note, now());
  });
  revalidatePath(`/learning/skill-architect/${id}`);
  return updated;
}
