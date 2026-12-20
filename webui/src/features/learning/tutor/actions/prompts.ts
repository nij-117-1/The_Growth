// src/features/learning/tutor/actions/prompts.ts
/**
 * Server Actions for the Adaptive Tutor prompt template library, now backed by
 * local files in DATA_DIR/tutor/prompts/ instead of the backend. The PromptManager
 * page and the Tutor page both call these; templates are shared, not per-user.
 */
"use server";

import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import {
  PromptResponseSchema,
  PromptSaveSchema,
  type PromptActionResponse,
  type PromptResponse,
  type PromptSaveValues,
} from "../types";
import {
  deletePromptFromStore,
  duplicatePromptInStore,
  getPromptFromStore,
  listPromptFiles,
  renamePromptInStore,
  savePromptToStore,
} from "../lib/prompt-db";
import { parseOrThrow } from "../lib/parse";

export async function listPromptsAction(): Promise<string[]> {
  const prompts = await listPromptFiles();
  return prompts.map((prompt) => prompt.name);
}

/** Returns the full template documents (name + content + timestamps). */
export async function getAllPromptsAction(): Promise<PromptResponse[]> {
  return listPromptFiles();
}

export async function getPromptAction(name: string): Promise<PromptResponse> {
  const prompt = await getPromptFromStore(name);
  if (!prompt) throw new Error("Prompt not found.");
  return parseOrThrow(PromptResponseSchema, prompt, "Invalid prompt");
}

export async function savePromptAction(
  input: PromptSaveValues
): Promise<PromptActionResponse> {
  await validateIdentity();
  const payload = parseOrThrow(PromptSaveSchema, input, "Invalid prompt payload");
  await savePromptToStore(payload.name, payload.content);

  revalidatePath("/learning/adaptive-tutor");
  return { message: `Prompt '${payload.name}' saved successfully` };
}

/** Renames a template and replaces its content in one step (no copy is left behind). */
export async function renamePromptAction(
  oldName: string,
  input: PromptSaveValues
): Promise<PromptActionResponse> {
  await validateIdentity();
  const payload = parseOrThrow(PromptSaveSchema, input, "Invalid prompt payload");
  await renamePromptInStore(oldName, payload.name, payload.content);

  revalidatePath("/learning/adaptive-tutor");
  return { message: `Prompt renamed to '${payload.name}'` };
}

/** Copies a template under a new "<name>-copy" name and returns the copy. */
export async function duplicatePromptAction(name: string): Promise<PromptResponse> {
  await validateIdentity();
  const copy = await duplicatePromptInStore(name);

  revalidatePath("/learning/adaptive-tutor");
  return parseOrThrow(PromptResponseSchema, copy, "Invalid prompt");
}

export async function deletePromptAction(name: string): Promise<void> {
  await validateIdentity();
  const removed = await deletePromptFromStore(name);
  if (!removed) throw new Error("Prompt not found.");
  revalidatePath("/learning/adaptive-tutor");
}
