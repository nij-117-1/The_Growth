// src/features/learning/projects/actions/saved.ts
/**
 * Server Actions for saved projects (the learner's current project list).
 * The owner comes from the session, never from the client. Every action
 * returns the full list for the active master subject, so the UI can replace
 * its state with one value.
 */
"use server";

import { z } from "zod";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { safeParse } from "@/lib/validate";
import { asResult, type ActionResult } from "@/features/learning/guides/lib/result";
import { clampProject } from "../lib/clamp";
import { titleKey } from "../lib/title";
import {
  changeSavedProject,
  insertSavedProjects,
  listSavedProjects,
  removeSavedProject,
  restoreSavedProject,
} from "../lib/db";
import {
  SaveProjectsInputSchema,
  SavedProjectPatchSchema,
  SavedProjectCommentSchema,
  type SavedProject,
  type SavedProjectPatch,
  type SaveProjectsInput,
} from "../types";

export type SavedResult = ActionResult<SavedProject[]>;

const CommentTextSchema = SavedProjectCommentSchema.shape.text;

async function currentScope(): Promise<{ owner: string; scope: MasterSubjectScope }> {
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  return { owner: identity.username, scope };
}

function requireActiveSubject(scope: MasterSubjectScope): void {
  if (!scope.activeId) throw new Error("Choose a master subject first from the Learning page.");
}

function missingProject(): never {
  throw new Error("That project was not found. It may have been removed.");
}

export async function listSavedProjectsAction(): Promise<SavedProject[]> {
  const { owner, scope } = await currentScope();
  return listSavedProjects(owner, scope);
}

/** Saves generated projects. A title that is already saved in this subject is skipped. */
export async function saveProjectsAction(input: SaveProjectsInput): Promise<SavedResult> {
  return asResult(async () => {
    const { owner, scope } = await currentScope();
    requireActiveSubject(scope);
    const payload = safeParse(SaveProjectsInputSchema, input, "Invalid projects to save");

    const seen = new Set((await listSavedProjects(owner, scope)).map((p) => titleKey(p.title)));
    const now = new Date().toISOString();
    const fresh: SavedProject[] = [];
    for (const project of payload.projects.map(clampProject)) {
      const key = titleKey(project.title);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      fresh.push({
        id: crypto.randomUUID(),
        owner,
        masterSubjectId: scope.activeId ?? undefined,
        title: project.title.trim(),
        description: project.description.trim(),
        key_concepts: project.key_concepts,
        estimated_hours: project.estimated_hours ?? null,
        prerequisites: project.prerequisites,
        deliverables: project.deliverables,
        stretch_goals: project.stretch_goals,
        comments: [],
        status: "not_started",
        completedAt: null,
        createdAt: now,
        updatedAt: now,
      });
    }
    if (fresh.length === 0) return listSavedProjects(owner, scope);
    return insertSavedProjects(fresh, owner, scope);
  });
}

export async function updateSavedProjectAction(
  id: string,
  patch: SavedProjectPatch,
): Promise<SavedResult> {
  return asResult(async () => {
    const { owner, scope } = await currentScope();
    const edits = safeParse(SavedProjectPatchSchema, patch, "Invalid project changes");
    const now = new Date().toISOString();
    const updated = await changeSavedProject(id, owner, scope, (project) => {
      const next = { ...project, ...edits, updatedAt: now };
      if (edits.status !== undefined && edits.status !== project.status) {
        // Keep the completion date in step with the status.
        next.completedAt = edits.status === "done" ? now : null;
      }
      return next;
    });
    return updated ?? missingProject();
  });
}

export async function deleteSavedProjectAction(id: string): Promise<SavedResult> {
  return asResult(async () => {
    const { owner, scope } = await currentScope();
    const updated = await removeSavedProject(id, owner, scope);
    return updated ?? missingProject();
  });
}

/** Undo for a delete. The client sends back the project it just removed. */
export async function restoreSavedProjectAction(project: SavedProject): Promise<SavedResult> {
  return asResult(async () => {
    const { owner, scope } = await currentScope();
    requireActiveSubject(scope);
    const restored = await restoreSavedProject(clampProject(project), owner, scope);
    if (restored === null) throw new Error("That project is already back in your list.");
    return restored;
  });
}

export async function addSavedProjectCommentAction(id: string, text: string): Promise<SavedResult> {
  return asResult(async () => {
    const { owner, scope } = await currentScope();
    const body = safeParse(z.object({ text: CommentTextSchema }), { text }, "Invalid comment").text;
    const now = new Date().toISOString();
    const updated = await changeSavedProject(id, owner, scope, (project) => ({
      ...project,
      comments: [...project.comments, { id: crypto.randomUUID(), text: body, createdAt: now }],
      updatedAt: now,
    }));
    return updated ?? missingProject();
  });
}

export async function deleteSavedProjectCommentAction(id: string, commentId: string): Promise<SavedResult> {
  return asResult(async () => {
    const { owner, scope } = await currentScope();
    const updated = await changeSavedProject(id, owner, scope, (project) => ({
      ...project,
      comments: project.comments.filter((comment) => comment.id !== commentId),
      updatedAt: new Date().toISOString(),
    }));
    return updated ?? missingProject();
  });
}
