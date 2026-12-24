// src/features/learning/tutor/actions/prompts.ts
/**
 * Server Actions for the Adaptive Tutor prompt template library, backed by
 * files in DATA_DIR/tutor/prompts/. Templates are shared by all users.
 * Every action needs a signed-in user and returns failures as plain messages.
 */
"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import {
  PromptSaveSchema,
  type PromptResponse,
  type PromptSaveValues,
  type TutorActionResult,
} from "../types";
import {
  deletePromptFromStore,
  duplicatePromptInStore,
  listPromptFiles,
  renamePromptInStore,
  savePromptToStore,
} from "../lib/prompt-db";
import { parseOrThrow } from "../lib/parse";
import { toPlainError } from "../lib/action-error";

async function run<T>(task: () => Promise<T>, fallback: string): Promise<TutorActionResult<T>> {
  await validateIdentity();
  try {
    return { ok: true, data: await task() };
  } catch (error) {
    unstable_rethrow(error);
    return { ok: false, error: toPlainError(error, fallback) };
  }
}

/** Returns the full template documents (name, content, timestamps). */
export async function getAllPromptsAction(): Promise<TutorActionResult<PromptResponse[]>> {
  return run(listPromptFiles, "The templates could not be loaded.");
}

export async function savePromptAction(
  input: PromptSaveValues
): Promise<TutorActionResult<PromptResponse>> {
  return run(async () => {
    const payload = parseOrThrow(PromptSaveSchema, input, "Invalid template");
    const saved = await savePromptToStore(payload.name, payload.content);
    revalidatePath("/learning/adaptive-tutor");
    return saved;
  }, "The template could not be saved.");
}

/** Renames a template and replaces its content in one step (no copy is left behind). */
export async function renamePromptAction(
  oldName: string,
  input: PromptSaveValues
): Promise<TutorActionResult<PromptResponse>> {
  return run(async () => {
    const payload = parseOrThrow(PromptSaveSchema, input, "Invalid template");
    const renamed = await renamePromptInStore(String(oldName), payload.name, payload.content);
    revalidatePath("/learning/adaptive-tutor");
    return renamed;
  }, "The template could not be renamed.");
}

/** Copies a template under a new "<name>-copy" name and returns the copy. */
export async function duplicatePromptAction(name: string): Promise<TutorActionResult<PromptResponse>> {
  return run(async () => {
    const copy = await duplicatePromptInStore(String(name));
    revalidatePath("/learning/adaptive-tutor");
    return copy;
  }, "The template could not be duplicated.");
}

export async function deletePromptAction(name: string): Promise<TutorActionResult<null>> {
  return run(async () => {
    if (!(await deletePromptFromStore(String(name)))) throw new Error("Template not found.");
    revalidatePath("/learning/adaptive-tutor");
    return null;
  }, "The template could not be deleted.");
}
