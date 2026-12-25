/**
 * Server Actions that bring Explainer, How to Be 1%, and Topic of the Day material into maps.
 * A new map is created here. A branch for an open map is only returned; the editor adds and saves it.
 */
"use server";

import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { safeParse } from "@/lib/validate";
import { createMap } from "../lib/db";
import { writeGuideLater } from "../lib/guide";
import { importAsNode, listImportOptions } from "../lib/sources";
import { ImportRefSchema, type ActionResult, type ImportOptions, type KnowledgeNode } from "../types";

function failed(error: unknown, fallback: string): { ok: false; error: string } {
  return { ok: false, error: error instanceof Error ? error.message : fallback };
}

export async function listImportOptionsAction(): Promise<ActionResult<ImportOptions>> {
  const { username } = await validateIdentity();
  try {
    return { ok: true, data: await listImportOptions(username) };
  } catch (error) {
    return failed(error, "Could not load your study material.");
  }
}

export async function createMapFromSourceAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const { username } = await validateIdentity();
  try {
    const { node, source } = await importAsNode(username, safeParse(ImportRefSchema, input, "Invalid import"));
    const map = await createMap(username, node.title, { root: node, source });
    writeGuideLater(username, map);
    revalidatePath("/learning/knowledge-map");
    return { ok: true, data: { id: map.id } };
  } catch (error) {
    return failed(error, "Could not create the map.");
  }
}

export async function importBranchAction(input: unknown): Promise<ActionResult<KnowledgeNode>> {
  const { username } = await validateIdentity();
  try {
    const { node } = await importAsNode(username, safeParse(ImportRefSchema, input, "Invalid import"));
    return { ok: true, data: node };
  } catch (error) {
    return failed(error, "Could not import.");
  }
}
