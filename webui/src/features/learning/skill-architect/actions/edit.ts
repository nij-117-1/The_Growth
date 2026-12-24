// src/features/learning/skill-architect/actions/edit.ts
/**
 * Server Actions for editing a saved tree: rename, add, or remove a root skill,
 * and regenerate the tree for the same topic while keeping done marks. Each
 * save is a read-modify-write under the tree's file lock (updateTree). The
 * owner comes from the session.
 */
"use server";

import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { safeParse } from "@/lib/validate";
import { getTree, updateTree } from "../lib/db";
import { generateSkillTree } from "../lib/generate";
import { applyRegeneration, assertUnchanged } from "../lib/progress";
import { addRootSkill, removeRootSkill, renameRootSkill } from "../lib/tree-edit";
import {
  RegenerateTreeInputSchema,
  type SkillArchitectTree,
} from "../types";

function now(): string {
  return new Date().toISOString();
}

function refresh(id: string): void {
  revalidatePath(`/learning/skill-architect/${id}`);
}

export async function renameSkillAction(id: string, skillId: string, name: string): Promise<SkillArchitectTree> {
  const identity = await validateIdentity();
  const updated = await updateTree(id, identity.username, (tree) => renameRootSkill(tree, skillId, name, now()));
  refresh(id);
  return updated;
}

export async function addSkillAction(id: string, levelIndex: number, name: string): Promise<SkillArchitectTree> {
  const identity = await validateIdentity();
  const updated = await updateTree(id, identity.username, (tree) => addRootSkill(tree, levelIndex, name, now()));
  refresh(id);
  return updated;
}

/** Removing a done skill needs `allowCompleted`, which the UI sets only after the learner confirms. */
export async function removeSkillAction(id: string, skillId: string, allowCompleted: boolean): Promise<SkillArchitectTree> {
  const identity = await validateIdentity();
  const updated = await updateTree(id, identity.username, (tree) =>
    removeRootSkill(tree, skillId, allowCompleted === true, now()),
  );
  refresh(id);
  return updated;
}

/**
 * Generates a new tree for the saved topic and keeps done marks for skills that match
 * by id, name, or position. Skills that are gone lose their done mark. Throws if the
 * tree changed while the model was running.
 */
export async function regenerateSkillTreeAction(id: string, input: unknown): Promise<SkillArchitectTree> {
  const identity = await validateIdentity();
  const payload = safeParse(RegenerateTreeInputSchema, input, "Invalid regenerate input");
  const snapshot = await getTree(id, identity.username);
  if (!snapshot) throw new Error("Skill tree not found.");

  const generated = await generateSkillTree({
    domain_or_skill: snapshot.topic,
    current_proficiency: payload.current_proficiency,
    target_mastery_level: payload.target_mastery_level,
    ...(payload.learning_constraints ? { learning_constraints: payload.learning_constraints } : {}),
  });

  const updated = await updateTree(id, identity.username, (current) => {
    assertUnchanged(current, snapshot);
    return applyRegeneration(current, generated, now(), payload);
  });
  refresh(id);
  return updated;
}
