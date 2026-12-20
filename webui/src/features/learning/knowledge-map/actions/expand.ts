// src/features/learning/knowledge-map/actions/expand.ts
/**
 * Server Action: the learner writes what they know about a node, and the model adds the branches
 * that text supports. The text is kept on the node as its notes.
 */
"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { safeParse } from "@/lib/validate";
import { findAtPath, flattenNodes, mapAtPath, titlesAlongPath } from "@/features/learning/roadmap/lib/tree";
import { getMap, saveMap } from "../lib/db";
import { generateBranches } from "../lib/generate";
import { ExpandKnowledgeNodeInputSchema, MAX_MAP_NODES, type ExpandKnowledgeNodeResult, type KnowledgeNode } from "../types";

/**
 * Adds branches under the node at `path`. `baseVersion` is the map version the learner was looking
 * at. If the map has changed since, the branches are not kept and the latest map is returned.
 */
export async function expandKnowledgeNodeAction(
  mapId: string,
  path: string[],
  text: string,
  baseVersion: number,
): Promise<ExpandKnowledgeNodeResult> {
  const input = safeParse(ExpandKnowledgeNodeInputSchema, { mapId, path, text, baseVersion }, "Invalid request");
  const identity = await validateIdentity();
  const map = await getMap(identity.username, input.mapId);
  if (!map) throw new Error("This map no longer exists.");

  const topics = [map.root];
  const node = findAtPath(topics, input.path);
  if (!node) throw new Error("That point no longer exists. Refresh the page and try again.");

  const parentPath = input.path.slice(0, -1);
  const siblings = parentPath.length === 0 ? [] : findAtPath(topics, parentPath)?.subtopics ?? [];
  const existingTitles = [
    ...node.subtopics.map((child) => child.title),
    ...siblings.filter((sibling) => sibling.id !== node.id).map((sibling) => sibling.title),
  ];

  const currentTotal = flattenNodes(topics).length;
  if (currentTotal >= MAX_MAP_NODES) {
    throw new Error(`A map can hold ${MAX_MAP_NODES} nodes. Remove some before adding more.`);
  }

  const titles = await generateBranches({
    map_subject: map.subject,
    path_titles: titlesAlongPath(topics, input.path),
    existing_titles: existingTitles,
    learner_text: input.text,
  });

  // Skip titles the node already has, then cap the batch so the map stays within its limit.
  const seen = new Set(node.subtopics.map((child) => child.title.trim().toLowerCase()));
  const fresh: string[] = [];
  for (const title of titles.map((t) => t.trim())) {
    const key = title.toLowerCase();
    if (!title || seen.has(key)) continue;
    seen.add(key);
    fresh.push(title);
  }
  const room = Math.max(0, MAX_MAP_NODES - currentTotal);
  const added: KnowledgeNode[] = fresh
    .slice(0, room)
    .map((title) => ({ id: crypto.randomUUID(), title, notes: "", subtopics: [] }));

  const notesAddition = input.text;
  const nextTopics = mapAtPath(topics, input.path, (target) => ({
    ...target,
    notes: [target.notes, notesAddition].filter(Boolean).join("\n\n"),
    subtopics: [...target.subtopics, ...added],
  }));

  const outcome = await saveMap(
    identity.username,
    { ...map, root: nextTopics[0], updatedAt: new Date().toISOString() },
    input.baseVersion,
  );
  if (outcome.status === "missing") throw new Error("Failed to save the map.");
  if (outcome.status === "conflict") return { ok: false, reason: "conflict", latest: outcome.latest };

  const updated = findAtPath([outcome.map.root], input.path);
  if (!updated) throw new Error("Failed to read the updated point.");
  return { ok: true, node: updated, map: outcome.map };
}
