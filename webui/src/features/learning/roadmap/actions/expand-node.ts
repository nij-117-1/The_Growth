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
import {
  ExpandNodeInputSchema,
  MAX_ROADMAP_NODES,
  RoadmapSubtopic,
} from "../types";
import { generateChildPoints } from "../lib/generate";
import { getRoadmap, saveRoadmap } from "../lib/db";
import { findAtPath, flattenNodes, mapAtPath, newSubtopic, titlesAlongPath } from "../lib/tree";

export async function expandNodeAction(
  roadmapId: string,
  path: string[],
  count: number,
  focus = ""
): Promise<RoadmapSubtopic[]> {
  const input = safeParse(ExpandNodeInputSchema, { path, count, focus }, "Invalid expansion request");
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  const roadmap = await getRoadmap(roadmapId, identity.username, scope);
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
    persona: roadmap.persona,
    subject: roadmap.subject,
    target_level: roadmap.target_level,
    mode: roadmap.mode,
    path_titles: titlesAlongPath(roadmap.main_topics, input.path),
    existing_titles: existingTitles,
    count: input.count,
    focus: input.focus,
  });

  // Drop titles the node already has (case-insensitive) so repeated requests do not duplicate.
  const seen = new Set(node.subtopics.map((child) => child.title.trim().toLowerCase()));
  const fresh = titles
    .map((title) => title.trim())
    .filter((title) => title && !seen.has(title.toLowerCase()));
  if (fresh.length === 0) throw new Error("The model returned no new points. Try again or change the focus.");

  const added = fresh.map((title) => newSubtopic(title));
  roadmap.main_topics = mapAtPath(roadmap.main_topics, input.path, (target) => ({
    ...target,
    subtopics: [...target.subtopics, ...added],
  }));
  roadmap.updatedAt = new Date().toISOString();

  const saved = await saveRoadmap(roadmap.id, identity.username, roadmap, scope);
  if (!saved) throw new Error("Failed to save the roadmap.");

  const updated = findAtPath(saved.main_topics, input.path);
  return updated ? updated.subtopics : [];
}
