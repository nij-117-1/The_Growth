"use server";

/**
 * Server actions for the Prompt Studio: create prompts, save new versions,
 * restore an older version, and delete. Each action checks the session first.
 */
import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { prompts } from "../lib/prompt-studio";
import type { StudioBody, StudioResult } from "../lib/studio-config";

const PAGE = "/agent-builder/prompts";

export async function createPromptAction(body: StudioBody): Promise<StudioResult> {
  await validateIdentity();
  const result = await prompts.create(body);
  revalidatePath(PAGE);
  return result;
}

export async function savePromptVersionAction(id: string, body: StudioBody, note: string): Promise<StudioResult> {
  await validateIdentity();
  const result = await prompts.save(id, body, note);
  revalidatePath(PAGE);
  revalidatePath(`${PAGE}/${id}`);
  return result;
}

export async function restorePromptVersionAction(id: string, version: number): Promise<StudioResult> {
  await validateIdentity();
  const result = await prompts.restore(id, version);
  revalidatePath(PAGE);
  revalidatePath(`${PAGE}/${id}`);
  return result;
}

export async function deletePromptAction(id: string): Promise<void> {
  await validateIdentity();
  await prompts.remove(id);
  revalidatePath(PAGE);
}
