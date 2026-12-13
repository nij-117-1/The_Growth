// src/features/linguistic/simulator/actions/prompts.ts
/**
 * Server Actions for the Simulator system prompts, stored per user (replaces the Python
 * /linguistic/simulator/prompts endpoints). The old API had no DELETE, so saving an existing
 * name updates it, and a new name is created.
 */
"use server";

import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { parseOrThrow } from "../lib/input";
import { createPrompt, getPrompt, listPromptNames, updatePrompt } from "../lib/prompts-store";
import {
  PromptSaveSchema,
  type PromptActionResponse,
  type PromptResponse,
  type PromptSaveValues,
} from "../types";

async function currentUsername(): Promise<string> {
  return (await getCurrentIdentity()).username;
}

export async function listSimulatorPromptsAction(): Promise<string[]> {
  return listPromptNames(await currentUsername());
}

export async function getSimulatorPromptAction(name: string): Promise<PromptResponse> {
  const content = await getPrompt(await currentUsername(), name);
  return { name, content };
}

export async function saveSimulatorPromptAction(
  input: PromptSaveValues,
  existingNames: string[],
): Promise<PromptActionResponse> {
  const prompt = parseOrThrow(PromptSaveSchema, input, "Invalid simulator prompt payload");
  const username = await currentUsername();

  if (existingNames.includes(prompt.name)) {
    await updatePrompt(username, prompt.name, prompt.content);
    return { message: `Prompt '${prompt.name}' updated.` };
  }
  await createPrompt(username, prompt.name, prompt.content);
  return { message: `Prompt '${prompt.name}' created.` };
}
