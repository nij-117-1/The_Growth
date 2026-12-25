// src/features/learning/knowledge-map/actions/expand.ts
/**
 * Server Action: the learner writes what they know about a node, and the model adds the branches
 * that text supports. The text is kept on the node as its notes.
 */
"use server";

import { unstable_rethrow } from "next/navigation";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { safeParse } from "@/lib/validate";
import { findAtPath, flattenNodes, mapAtPath, titlesAlongPath } from "@/features/learning/roadmap/lib/tree";
import { newNode } from "../lib/node-ops";
import { getMap, saveMap } from "../lib/db";
import { generateBranches } from "../lib/generate";
import { ensureGuide } from "../lib/guide";
import { ExpandKnowledgeNodeInputSchema, MAX_MAP_NODES, NOTES_MAX, TITLE_MAX, type ExpandKnowledgeNodeResult, type KnowledgeNode } from "../types";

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
  try {
    return await expand(mapId, path, text, baseVersion);
  } catch (error) {
    unstable_rethrow(error); // A sign-in redirect must reach Next, not become an error message.
    return { ok: false, reason: "error", error: error instanceof Error ? error.message : "Could not add branches." };
  }
}

async function expand(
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

  let notes = [node.notes, input.text].filter(Boolean).join("\n\n");
  if (notes.length > NOTES_MAX) {
    throw new Error("The notes on this point are full. Shorten them, then add branches again.");
  }

  const guide = await ensureGuide(identity.username, map);
  const { branches: titles, question, isRequest } = await generateBranches(
    {
      map_subject: map.subject,
      path_titles: titlesAlongPath(topics, input.path),
      existing_titles: existingTitles,
      learner_text: input.text,
    },
    guide,
  );
  // A question or request is not something the learner knows: keep it out of their notes.
  if (isRequest) notes = node.notes;

  // Skip titles the node already has, then cap the batch so the map stays within its limit.
  const seen = new Set(node.subtopics.map((child) => child.title.trim().toLowerCase()));
  const fresh: string[] = [];
  for (const title of titles.map((t) => t.trim().slice(0, TITLE_MAX))) {
    const key = title.toLowerCase();
    if (!title || seen.has(key)) continue;
    seen.add(key);
    fresh.push(title);
  }
  const room = Math.max(0, MAX_MAP_NODES - currentTotal);
  const added: KnowledgeNode[] = fresh
    .slice(0, room)
    .map((title) => newNode(title, isRequest ? { origin: "ai" } : {}));

  // Nothing new to keep: the learner's text stays in the box so they can add detail to it.
  if (added.length === 0) return { ok: true, added: 0, question, map };

  const nextTopics = mapAtPath(topics, input.path, (target) => ({
    ...target,
    notes,
    subtopics: [...target.subtopics, ...added],
  }));

  const outcome = await saveMap(
    identity.username,
    { ...map, root: nextTopics[0], updatedAt: new Date().toISOString() },
    input.baseVersion,
  );
  if (outcome.status === "missing") throw new Error("Failed to save the map.");
  if (outcome.status === "conflict") return { ok: false, reason: "conflict", latest: outcome.latest };

  return { ok: true, added: added.length, question: "", map: outcome.map };
}
