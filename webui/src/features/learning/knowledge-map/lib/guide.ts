/** The per-map tutor guide: written once, stored on the map, and reused. Server-only. */
import "server-only";
import { after } from "next/server";
import type { KnowledgeMap } from "../types";
import { setMapGuide } from "./db";
import { generateGuide } from "./generate";
import { branchToMarkdown } from "./outline";

export async function writeGuide(username: string, map: KnowledgeMap): Promise<string> {
  const guide = await generateGuide(map.subject, branchToMarkdown(map.subject, map.root, false));
  await setMapGuide(username, map.id, guide);
  return guide;
}

/** The stored guide, or a new one. A failure never blocks the call that wanted it. */
export async function ensureGuide(username: string, map: KnowledgeMap): Promise<string> {
  if (map.guide.trim()) return map.guide;
  try {
    return await writeGuide(username, map);
  } catch (error) {
    console.warn("[knowledge-map] Could not write the map guide.", error instanceof Error ? error.message : error);
    return "";
  }
}

/**
 * Writes the guide for a new map once the response has gone, so creating a map is not slowed and
 * the editor's first actions are not queued behind a model call.
 */
export function writeGuideLater(username: string, map: KnowledgeMap): void {
  after(() => ensureGuide(username, map));
}
