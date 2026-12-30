// src/features/learning/knowledge-map/actions/maps.ts
/**
 * Server Actions for knowledge maps. The owner always comes from the signed-in identity.
 */
"use server";

import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { safeParse } from "@/lib/validate";
import { deleteChats } from "../lib/chat-store";
import { createMap, deleteMap, getMap, listMaps, saveMap } from "../lib/db";
import { coverage } from "../lib/node-ops";
import { writeGuideLater } from "../lib/guide";
import { KnowledgeMapSchema, MAX_MAP_NODES, SUBJECT_MAX, type ActionResult, type KnowledgeMap, type KnowledgeMapSummary, type SaveMapResult } from "../types";
import { flattenNodes } from "@/features/learning/roadmap/lib/tree";

function cleanSubject(raw: string): string {
  const subject = raw.trim();
  if (!subject) throw new Error("Give the map a subject.");
  if (subject.length > SUBJECT_MAX) throw new Error(`Keep the subject under ${SUBJECT_MAX} characters.`);
  return subject;
}

export async function listMapsAction(): Promise<KnowledgeMapSummary[]> {
  const identity = await validateIdentity();
  const maps = await listMaps(identity.username);
  return maps.map(({ id, subject, updatedAt, createdAt, root }) => {
    const { total, toExplore } = coverage(root);
    return { id, subject, updatedAt, createdAt, points: total, toExplore };
  });
}

export async function getMapAction(id: string): Promise<KnowledgeMap | null> {
  const identity = await validateIdentity();
  return getMap(identity.username, id);
}

export async function createMapAction(subject: string): Promise<ActionResult<{ id: string }>> {
  const identity = await validateIdentity();
  try {
    const map = await createMap(identity.username, cleanSubject(subject));
    writeGuideLater(identity.username, map);
    revalidatePath("/learn/knowledge-map");
    return { ok: true, data: { id: map.id } };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not create the map." };
  }
}

/**
 * Saves the whole map. `map.version` is the version the editor was based on. If the stored map has
 * moved on, nothing is written and the result carries the latest saved map instead.
 */
export async function saveMapAction(map: KnowledgeMap): Promise<SaveMapResult> {
  const identity = await validateIdentity();
  if (map.owner !== identity.username) throw new Error("You are not allowed to change this map.");
  const validated = safeParse(KnowledgeMapSchema, map, "Invalid knowledge map");
  if (flattenNodes([validated.root]).length > MAX_MAP_NODES) {
    throw new Error(`A map can hold ${MAX_MAP_NODES} nodes. Remove some before adding more.`);
  }
  const outcome = await saveMap(
    identity.username,
    { ...validated, subject: cleanSubject(validated.subject) },
    validated.version,
  );
  if (outcome.status === "missing") throw new Error("This map no longer exists.");
  if (outcome.status === "conflict") return { ok: false, reason: "conflict", latest: outcome.latest };
  revalidatePath("/learn/knowledge-map");
  revalidatePath(`/learn/knowledge-map/${outcome.map.id}`);
  return { ok: true, map: outcome.map };
}

export async function deleteMapAction(id: string): Promise<void> {
  const identity = await validateIdentity();
  // Only a map in the active skill may be removed, and its chats go with it.
  if (!(await getMap(identity.username, id))) return;
  await deleteMap(identity.username, id);
  await deleteChats(identity.username, id);
  revalidatePath("/learn/knowledge-map");
}
