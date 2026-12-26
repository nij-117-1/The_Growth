// src/features/learning/roadmap/actions/node-ops.ts
/**
 * Server Actions for the common edits: add, toggle done, rename, and delete, for one point or subpoint.
 *
 * Each action re-reads the stored roadmap under the file lock, changes only the node named by its
 * path, and returns the whole updated roadmap. Because nothing else is written, an edit cannot
 * overwrite subpoints that a generation wrote while the user was checking things off.
 */
"use server";

import { revalidatePath } from "next/cache";
import { recordLearning } from "@/features/learning/lib/activity";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { safeParse } from "@/lib/validate";
import {
  NewNodeInputSchema,
  NodeParentPathInputSchema,
  NodePathInputSchema,
  NodeTitleInputSchema,
  Roadmap,
  RoadmapMainPoint,
  RoadmapSchema,
  RoadmapSubtopic,
} from "../types";
import { changeRoadmap } from "../lib/db";
import { findAtPath, mapAtPath, markBranchDone, removeAtPath } from "../lib/tree";

const MISSING_NODE = "That point no longer exists. Refresh the page and try again.";

/**
 * Applies one edit to the stored roadmap, under the lock, on the CURRENT copy. When `path` is given,
 * the node at that path must still exist. The result passes the same schema check as saveRoadmapAction.
 */
async function changeTopics(
  roadmapId: string,
  path: string[] | null,
  edit: (topics: RoadmapMainPoint[]) => RoadmapMainPoint[],
): Promise<Roadmap> {
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  const saved = await changeRoadmap(roadmapId, identity.username, scope, (current) => {
    if (path && !findAtPath(current.main_topics, path)) throw new Error(MISSING_NODE);
    const next = safeParse(
      RoadmapSchema,
      { ...current, main_topics: edit(current.main_topics), updatedAt: new Date().toISOString() },
      "Invalid roadmap document",
    );
    return { next, result: next };
  });
  if (!saved) throw new Error("Roadmap not found.");

  revalidatePath("/learning/roadmap");
  revalidatePath(`/learning/roadmap/${roadmapId}`);
  return saved.result;
}

/** Adds a point under parentPath, or a main point when parentPath is empty. */
export async function addNodeAction(
  roadmapId: string,
  parentPath: string[],
  input: { id: string; title: string },
): Promise<Roadmap> {
  const safeParent = safeParse(NodeParentPathInputSchema, parentPath, "Invalid point");
  const node = safeParse(NewNodeInputSchema, input, "Invalid point");
  const added: RoadmapSubtopic = { id: node.id, title: node.title, done: false, subtopics: [] };
  return changeTopics(roadmapId, safeParent.length === 0 ? null : safeParent, (topics) =>
    safeParent.length === 0
      ? [...topics, added]
      : mapAtPath(topics, safeParent, (parent) => ({ ...parent, subtopics: [...parent.subtopics, added] })),
  );
}

/** Flips the done state of the point or subpoint at path. */
export async function toggleNodeAction(roadmapId: string, path: string[]): Promise<Roadmap> {
  const safePath = safeParse(NodePathInputSchema, path, "Invalid point");
  const saved = await changeTopics(roadmapId, safePath, (topics) =>
    mapAtPath(topics, safePath, (node) => markBranchDone(node, !node.done)),
  );
  const { username } = await validateIdentity();
  const done = findAtPath(saved.main_topics, safePath)?.done === true;
  await recordLearning(username, `roadmap:${roadmapId}:${safePath.join("/")}`.slice(0, 180), "Roadmap point", done);
  return saved;
}

/** Sets the title of the point or subpoint at path. */
export async function renameNodeAction(roadmapId: string, path: string[], title: string): Promise<Roadmap> {
  const safePath = safeParse(NodePathInputSchema, path, "Invalid point");
  const safeTitle = safeParse(NodeTitleInputSchema, title, "Invalid title");
  return changeTopics(roadmapId, safePath, (topics) =>
    mapAtPath(topics, safePath, (node) => ({ ...node, title: safeTitle })),
  );
}

/** Removes the point or subpoint at path, and everything under it. */
export async function removeNodeAction(roadmapId: string, path: string[]): Promise<Roadmap> {
  const safePath = safeParse(NodePathInputSchema, path, "Invalid point");
  return changeTopics(roadmapId, safePath, (topics) => removeAtPath(topics, safePath));
}
