// src/features/learning/roadmap/actions/expand-node.ts
/**
 * Server Action: adds one level of AI sub-points under any node of a roadmap.
 *
 * Depth is chosen by the user, one level per call. Nothing below the new points is generated
 * until the user expands one of them. Returns the node's full child list so the client can merge it.
 */
"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { safeParse } from "@/lib/validate";
import { failure } from "../lib/result";
import {
  ActionResult,
  ExpandNodeInputSchema,
  MAX_ROADMAP_NODES,
  RoadmapSubtopic,
} from "../types";
import { generateChildPoints } from "../lib/generate";
import { changeRoadmap, getRoadmap } from "../lib/db";
import { findAtPath, flattenNodes, mapAtPath, newSubtopic, titlesAlongPath } from "../lib/tree";

export async function expandNodeAction(
  roadmapId: string,
  path: string[],
  count: number,
  focus = ""
): Promise<ActionResult<RoadmapSubtopic[]>> {
  const identity = await validateIdentity();
  try {
    return { ok: true, data: await expandNode(identity.username, roadmapId, path, count, focus) };
  } catch (error) {
    return failure(error, "Could not generate subpoints. Try again.");
  }
}

async function expandNode(
  username: string,
  roadmapId: string,
  path: string[],
  count: number,
  focus: string
): Promise<RoadmapSubtopic[]> {
  const input = safeParse(ExpandNodeInputSchema, { path, count, focus }, "Invalid expansion request");
  const scope = await getMasterSubjectScope(username);
  const roadmap = await getRoadmap(roadmapId, username, scope);
  if (!roadmap) throw new Error("Roadmap not found.");

  const node = findAtPath(roadmap.main_topics, input.path);
  if (!node) throw new Error("That point no longer exists. Refresh the page and try again.");

  const currentTotal = flattenNodes(roadmap.main_topics).length;
  if (currentTotal + input.count > MAX_ROADMAP_NODES) {
    throw new Error(
      `A roadmap can hold ${MAX_ROADMAP_NODES} points. This one has ${currentTotal}, so only ${Math.max(
        0,
        MAX_ROADMAP_NODES - currentTotal
      )} more fit. Remove some points or request fewer.`
    );
  }

  const parentPath = input.path.slice(0, -1);
  const siblings = parentPath.length === 0
    ? roadmap.main_topics
    : findAtPath(roadmap.main_topics, parentPath)?.subtopics ?? [];
  const existingTitles = [
    ...node.subtopics.map((child) => child.title),
    ...siblings.filter((sibling) => sibling.id !== node.id).map((sibling) => sibling.title),
  ];

  const titles = await generateChildPoints({
    persona: roadmap.persona || `An experienced ${roadmap.persona_style || "industry expert"} in ${roadmap.subject}.`,
    subject: roadmap.subject,
    target_level: roadmap.target_level,
    mode: roadmap.mode,
    path_titles: titlesAlongPath(roadmap.main_topics, input.path),
    existing_titles: existingTitles,
    count: input.count,
    focus: input.focus,
    user_instructions: roadmap.user_instructions ?? "",
  });

  // The model call ran without the lock, so re-read the stored roadmap under the lock and merge
  // only the new points into it. Edits saved while the model ran (checkboxes, renames) are kept.
  const result = await changeRoadmap(roadmap.id, username, scope, (current) => {
    const currentNode = findAtPath(current.main_topics, input.path);
    if (!currentNode) throw new Error("That point no longer exists. Refresh the page and try again.");

    const currentTotal = flattenNodes(current.main_topics).length;
    if (currentTotal + input.count > MAX_ROADMAP_NODES) {
      throw new Error(
        `A roadmap can hold ${MAX_ROADMAP_NODES} points. This one has ${currentTotal}, so only ${Math.max(
          0,
          MAX_ROADMAP_NODES - currentTotal
        )} more fit. Remove some points or request fewer.`
      );
    }

    // Drop titles the node already has (case-insensitive) so repeated requests do not duplicate.
    const seen = new Set(currentNode.subtopics.map((child) => child.title.trim().toLowerCase()));
    const fresh = titles
      .map((title) => title.trim())
      .filter((title) => title && !seen.has(title.toLowerCase()));
    if (fresh.length === 0) throw new Error("The model returned no new points. Try again or change the focus.");

    const added = fresh.map((title) => newSubtopic(title));
    const nextTopics = mapAtPath(current.main_topics, input.path, (target) => ({
      ...target,
      subtopics: [...target.subtopics, ...added],
    }));
    const next = { ...current, main_topics: nextTopics, updatedAt: new Date().toISOString() };
    const updated = findAtPath(nextTopics, input.path);
    return { next, result: updated ? updated.subtopics : [] };
  });
  if (!result) throw new Error("Failed to save the roadmap.");

  return result.result;
}
