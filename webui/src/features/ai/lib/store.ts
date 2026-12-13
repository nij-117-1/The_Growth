// src/features/ai/lib/store.ts
/**
 * JSON-file store for per-user model profiles and the optional admin shared key.
 * Secrets are encrypted at rest (see crypto.ts).
 * Server-only. Path: AI_SETTINGS_JSON_PATH (default ./data/ai-settings.json).
 *
 * Shape per user:
 *   profiles          list of model profiles (name, model, base URL, encrypted key)
 *   defaultProfileId  profile used on pages with no choice of their own
 *   pageSelections    { "/some/page": profileId } the profile the user last picked on that page
 */
import "server-only";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { decryptSecret, encryptSecret } from "./crypto";

export interface StoredAiConfig {
  modelName: string;
  baseUrl: string;
  apiKeyEncrypted: string;
  updatedAt: string;
}

export interface StoredProfile extends StoredAiConfig {
  id: string;
  name: string;
  createdAt: string;
}

/** Speech endpoint for one user. Blank base URL or key falls back to the default chat profile. */
export interface StoredSpeechConfig {
  baseUrl: string;
  model: string;
  /** Voice name for text-to-speech. Unused for transcription. */
  voice: string;
  apiKeyEncrypted: string;
  updatedAt: string;
}

export type SpeechKind = "tts" | "transcription";

export interface UserAiState {
  profiles: StoredProfile[];
  defaultProfileId: string | null;
  pageSelections: Record<string, string>;
  speech?: Partial<Record<SpeechKind, StoredSpeechConfig>>;
}

interface AiSettingsFile {
  shared: StoredAiConfig | null;
  users: Record<string, UserAiState>;
}

function emptyUserState(): UserAiState {
  return { profiles: [], defaultProfileId: null, pageSelections: {} };
}

function storePath(): string {
  const configured = process.env.AI_SETTINGS_JSON_PATH || "./data/ai-settings.json";
  return path.resolve(process.cwd(), configured);
}

/** Files written before profiles existed hold one config per user. Turn each into a "Default" profile. */
function migrateUser(value: unknown): UserAiState {
  const record = value as Partial<UserAiState> & Partial<StoredAiConfig>;
  if (Array.isArray(record.profiles)) {
    return {
      profiles: record.profiles,
      defaultProfileId: record.defaultProfileId ?? null,
      pageSelections: record.pageSelections ?? {},
      speech: record.speech,
    };
  }
  if (typeof record.modelName === "string" && typeof record.apiKeyEncrypted === "string") {
    const migrated: StoredProfile = {
      id: "default",
      name: "Default",
      modelName: record.modelName,
      baseUrl: record.baseUrl ?? "",
      apiKeyEncrypted: record.apiKeyEncrypted,
      updatedAt: record.updatedAt ?? new Date().toISOString(),
      createdAt: record.updatedAt ?? new Date().toISOString(),
    };
    return { profiles: [migrated], defaultProfileId: migrated.id, pageSelections: {} };
  }
  return emptyUserState();
}

async function readFile(): Promise<AiSettingsFile> {
  try {
    const parsed = JSON.parse(await fs.readFile(storePath(), "utf8")) as Partial<AiSettingsFile>;
    const users: Record<string, UserAiState> = {};
    for (const [username, value] of Object.entries(parsed.users ?? {})) {
      users[username] = migrateUser(value);
    }
    return { shared: parsed.shared ?? null, users };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { shared: null, users: {} };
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

export function newProfileId(): string {
  return randomUUID();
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

export async function getUserState(username: string): Promise<UserAiState> {
  const file = await readFile();
  return file.users[username] ?? emptyUserState();
}

/** Applies a change to one user's state inside the write queue. */
export function updateUserState(username: string, change: (state: UserAiState) => void): Promise<void> {
  return mutate((file) => {
    const state = file.users[username] ?? emptyUserState();
    change(state);
    file.users[username] = state;
  });
}

export async function getSharedConfig(): Promise<StoredAiConfig | null> {
  return (await readFile()).shared;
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

/** Decrypts a stored key. Only call on the server, never return the result to the client. */
export function revealApiKey(config: Pick<StoredAiConfig, "apiKeyEncrypted">): string {
  return decryptSecret(config.apiKeyEncrypted);
}
