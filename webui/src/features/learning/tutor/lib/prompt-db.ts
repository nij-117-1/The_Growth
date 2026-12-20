// src/features/learning/tutor/lib/prompt-db.ts
/**
 * File-backed storage for tutor persona system prompts, one JSON file per
 * template under DATA_DIR/tutor/prompts/<name>.json. Replaces the backend-managed
 * prompt library so templates live entirely in the Next.js app. Templates are
 * shared across users (a persona library), not owner-scoped.
 */
import { dataPath } from "@/lib/data-dir";
import { promises as fs } from "fs";
import path from "path";
import { withFileLock, writeJsonAtomic } from "@/features/user-data/lib/json-file";
import { PromptResponseSchema, type PromptResponse } from "../types";

const PROMPTS_DIR = dataPath("tutor", "prompts");

/** Prompt names are validated by PromptSaveSchema; guard file paths anyway. */
function isSafeName(name: string): boolean {
  return /^[\w.-]+$/.test(name);
}

function promptFile(name: string): string {
  return path.join(PROMPTS_DIR, `${name}.json`);
}

async function readPromptFile(name: string): Promise<PromptResponse | null> {
  if (!isSafeName(name)) return null;
  try {
    const data = await fs.readFile(promptFile(name), "utf8");
    const parsed = PromptResponseSchema.safeParse(JSON.parse(data));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** True when a file exists on disk, even if its contents are unreadable. */
async function promptFileExists(name: string): Promise<boolean> {
  if (!isSafeName(name)) return false;
  try {
    await fs.access(promptFile(name));
    return true;
  } catch {
    return false;
  }
}

export async function listPromptFiles(): Promise<PromptResponse[]> {
  let names: string[];
  try {
    names = await fs.readdir(PROMPTS_DIR);
  } catch {
    return [];
  }

  const prompts: PromptResponse[] = [];
  for (const name of names) {
    if (!name.endsWith(".json")) continue;
    const prompt = await readPromptFile(name.slice(0, -5));
    if (prompt) prompts.push(prompt);
  }
  return prompts.sort((a, b) => a.name.localeCompare(b.name));
}

export async function getPromptFromStore(name: string): Promise<PromptResponse | null> {
  return readPromptFile(name);
}

export async function savePromptToStore(
  name: string,
  content: string
): Promise<PromptResponse> {
  if (!isSafeName(name)) throw new Error("Invalid prompt name.");
  const file = promptFile(name);
  return withFileLock(file, async () => {
    const existing = await readPromptFile(name);
    const now = new Date().toISOString();
    const prompt: PromptResponse = {
      name,
      content,
      created_at: existing?.created_at ?? now,
      updated_at: now,
    };
    const validated = PromptResponseSchema.parse(prompt);
    await writeJsonAtomic(file, validated);
    return validated;
  });
}

/**
 * Renames a template and sets its content in one step. The new file is written
 * first, then the old one is removed, so a template is never lost. Refuses to
 * overwrite a different existing template.
 */
export async function renamePromptInStore(
  oldName: string,
  newName: string,
  content: string
): Promise<PromptResponse> {
  if (!isSafeName(newName)) throw new Error("Invalid prompt name.");
  const existing = await readPromptFile(oldName);
  if (!existing) throw new Error("Prompt not found.");
  if (newName !== oldName && (await promptFileExists(newName))) {
    throw new Error(`A template named "${newName}" already exists.`);
  }
  const now = new Date().toISOString();
  const renamed = PromptResponseSchema.parse({
    name: newName,
    content,
    created_at: existing.created_at ?? now,
    updated_at: now,
  });
  await fs.mkdir(PROMPTS_DIR, { recursive: true });
  await fs.writeFile(promptFile(newName), JSON.stringify(renamed, null, 2), "utf8");
  if (newName !== oldName) await fs.unlink(promptFile(oldName));
  return renamed;
}

/**
 * Copies a template under the next free "<name>-copy" name ("-copy-2", "-copy-3", …).
 * The original is left unchanged.
 */
export async function duplicatePromptInStore(name: string): Promise<PromptResponse> {
  const source = await readPromptFile(name);
  if (!source) throw new Error("Prompt not found.");

  const base = `${name}-copy`.slice(0, 180);
  let candidate = base;
  for (let n = 2; await promptFileExists(candidate); n++) {
    candidate = `${base}-${n}`;
  }

  const now = new Date().toISOString();
  const copy = PromptResponseSchema.parse({
    name: candidate,
    content: source.content,
    created_at: now,
    updated_at: now,
  });
  await fs.mkdir(PROMPTS_DIR, { recursive: true });
  await fs.writeFile(promptFile(candidate), JSON.stringify(copy, null, 2), "utf8");
  return copy;
}

export async function deletePromptFromStore(name: string): Promise<boolean> {
  if (!isSafeName(name)) return false;
  try {
    await fs.unlink(promptFile(name));
    return true;
  } catch {
    return false;
  }
}
