// src/features/linguistic/simulator/lib/prompts-store.ts
/**
 * Per-user storage for simulator system prompts. Replaces the Python YAML-file store. Each user
 * has one JSON file that maps the prompt name to its content. Server-only.
 */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";

const NAMESPACE = "linguistic.simulator-prompts";

type PromptMap = Record<string, string>;

function promptsFrom(raw: unknown): PromptMap {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const prompts: PromptMap = {};
  for (const [name, content] of Object.entries(raw)) {
    if (typeof content === "string") prompts[name] = content;
  }
  return prompts;
}

export async function listPromptNames(username: string): Promise<string[]> {
  return Object.keys(promptsFrom(await readUserData<unknown>(username, NAMESPACE, {})));
}

/** Throws "Prompt not found" when the name is unknown. */
export async function getPrompt(username: string, name: string): Promise<string> {
  const content = promptsFrom(await readUserData<unknown>(username, NAMESPACE, {}))[name];
  if (content === undefined) throw new Error("Prompt not found");
  return content;
}

/** Saves a new prompt. Like the old POST endpoint, an existing name is overwritten. */
export async function createPrompt(username: string, name: string, content: string): Promise<void> {
  await updateUserData<unknown>(username, NAMESPACE, {}, (raw) => ({ ...promptsFrom(raw), [name]: content }));
}

/** Updates an existing prompt. Throws "Prompt not found" when the name is unknown. */
export async function updatePrompt(username: string, name: string, content: string): Promise<void> {
  await updateUserData<unknown>(username, NAMESPACE, {}, (raw) => {
    const prompts = promptsFrom(raw);
    if (prompts[name] === undefined) throw new Error("Prompt not found");
    return { ...prompts, [name]: content };
  });
}
