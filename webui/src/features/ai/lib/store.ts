// src/features/ai/lib/store.ts
/**
 * JSON-file store for per-user AI credentials and the optional admin shared
 * configuration. Secrets are encrypted at rest (see crypto.ts).
 * Server-only. Path: AI_SETTINGS_JSON_PATH (default ./data/ai-settings.json).
 */
import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { decryptSecret, encryptSecret } from "./crypto";

export interface StoredAiConfig {
  modelName: string;
  baseUrl: string;
  apiKeyEncrypted: string;
  updatedAt: string;
}

interface AiSettingsFile {
  shared: StoredAiConfig | null;
  users: Record<string, StoredAiConfig>;
}

const EMPTY_FILE: AiSettingsFile = { shared: null, users: {} };

function storePath(): string {
  const configured = process.env.AI_SETTINGS_JSON_PATH || "./data/ai-settings.json";
  return path.resolve(process.cwd(), configured);
}

async function readFile(): Promise<AiSettingsFile> {
  try {
    const parsed = JSON.parse(await fs.readFile(storePath(), "utf8")) as Partial<AiSettingsFile>;
    return { shared: parsed.shared ?? null, users: parsed.users ?? {} };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { ...EMPTY_FILE, users: {} };
    throw error;
  }
}

// Serialise writes within this process so concurrent saves do not clobber each other.
let writeQueue: Promise<unknown> = Promise.resolve();

function mutate(change: (file: AiSettingsFile) => void): Promise<void> {
  const next = writeQueue.then(async () => {
    const file = await readFile();
    change(file);
    const target = storePath();
    await fs.mkdir(path.dirname(target), { recursive: true });
    const tmp = `${target}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(file, null, 2), { encoding: "utf8", mode: 0o600 });
    await fs.rename(tmp, target);
  });
  writeQueue = next.catch(() => undefined);
  return next;
}

export function buildStoredConfig(input: {
  modelName: string;
  baseUrl: string;
  apiKey: string;
}): StoredAiConfig {
  return {
    modelName: input.modelName,
    baseUrl: input.baseUrl,
    apiKeyEncrypted: encryptSecret(input.apiKey),
    updatedAt: new Date().toISOString(),
  };
}

export async function getUserConfig(username: string): Promise<StoredAiConfig | null> {
  const file = await readFile();
  return file.users[username] ?? null;
}

export async function getSharedConfig(): Promise<StoredAiConfig | null> {
  return (await readFile()).shared;
}

export async function saveUserConfig(username: string, config: StoredAiConfig): Promise<void> {
  await mutate((file) => {
    file.users[username] = config;
  });
}

export async function deleteUserConfig(username: string): Promise<void> {
  await mutate((file) => {
    delete file.users[username];
  });
}

export async function saveSharedConfig(config: StoredAiConfig): Promise<void> {
  await mutate((file) => {
    file.shared = config;
  });
}

export async function deleteSharedConfig(): Promise<void> {
  await mutate((file) => {
    file.shared = null;
  });
}

/** Decrypts a stored config's API key. Only call on the server, never return the result to the client. */
export function revealApiKey(config: StoredAiConfig): string {
  return decryptSecret(config.apiKeyEncrypted);
}
