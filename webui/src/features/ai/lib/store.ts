// src/features/ai/lib/store.ts
/**
 * JSON-file store for per-user model profiles and the optional admin shared key.
 * Secrets are encrypted at rest (see crypto.ts).
 * Server-only. Path: DATA_DIR/ai-settings.json (or AI_SETTINGS_JSON_PATH).
 *
 * Shape per user:
 *   profiles        list of model profiles (name, model, base URL, tier, encrypted key)
 *   defaults        { light, complex }: the default profile id for each tier
 *   pageSelections  { "/some/page": { light?, complex? } } the profile the user picked on that
 *                   page for each tier
 */
import { dataLocationFromEnv } from "@/lib/data-dir";
import "server-only";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { decryptSecret, encryptSecret } from "./crypto";
import { DEFAULT_MODEL_TIER, MODEL_TIERS, SHARED_PROFILE_ID, type ModelTier, type TierDefaults } from "../types";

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
  /** Profiles saved before tiers existed have no tier. They count as complex. */
  tier?: ModelTier;
}

/** A page's choice for each tier. A missing tier means "use the tier default". */
export type PageSelection = Partial<Record<ModelTier, string>>;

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
  defaults: TierDefaults;
  pageSelections: Record<string, PageSelection>;
  speech?: Partial<Record<SpeechKind, StoredSpeechConfig>>;
}

interface AiSettingsFile {
  shared: StoredAiConfig | null;
  users: Record<string, UserAiState>;
}

function emptyUserState(): UserAiState {
  return { profiles: [], defaults: { light: null, complex: null }, pageSelections: {} };
}

/** The tier a stored profile belongs to. Profiles without one count as the default tier. */
export function tierOf(profile: Pick<StoredProfile, "tier">): ModelTier {
  return profile.tier ?? DEFAULT_MODEL_TIER;
}

/**
 * Makes a user's state consistent. Applied on every read and write, so the rest of the code can
 * trust that:
 *   - every profile has a tier;
 *   - each tier default is a profile of that tier (or null when there is none);
 *   - each page choice points at a profile that still exists and still has that tier.
 * Choices that no longer fit are dropped. Shared-key choices are checked later, at resolve time.
 */
export function normalizeUserState(state: UserAiState): UserAiState {
  state.profiles = state.profiles.map((p) => ({ ...p, tier: tierOf(p) }));
  const byId = new Map(state.profiles.map((p) => [p.id, p]));

  for (const tier of MODEL_TIERS) {
    const current = state.defaults[tier];
    const valid = current ? byId.get(current) : undefined;
    if (!valid || tierOf(valid) !== tier) {
      state.defaults[tier] = state.profiles.find((p) => tierOf(p) === tier)?.id ?? null;
    }
  }

  for (const [page, selection] of Object.entries(state.pageSelections)) {
    for (const tier of MODEL_TIERS) {
      const id = selection[tier];
      if (!id || id === SHARED_PROFILE_ID) continue;
      const profile = byId.get(id);
      if (!profile || tierOf(profile) !== tier) delete selection[tier];
    }
    if (!selection.light && !selection.complex) delete state.pageSelections[page];
  }
  return state;
}

function storePath(): string {
  return dataLocationFromEnv("AI_SETTINGS_JSON_PATH", "ai-settings.json");
}

/** Reads one user's record from any of the formats the store has used. */
function migrateUser(value: unknown): UserAiState {
  const record = value as Partial<UserAiState> &
    Partial<StoredAiConfig> & { defaultProfileId?: string | null; pageSelections?: Record<string, unknown> };

  if (Array.isArray(record.profiles)) {
    const profiles = record.profiles.map((p) => ({ ...p, tier: tierOf(p) }));
    const legacyDefault = record.defaultProfileId ?? null;
    const defaults: TierDefaults = record.defaults ?? {
      light: null,
      complex: legacyDefault && profiles.some((p) => p.id === legacyDefault) ? legacyDefault : null,
    };
    // Old page choices were a plain profile id. Move each one into the slot for that profile's tier.
    const pageSelections: Record<string, PageSelection> = {};
    for (const [page, choice] of Object.entries(record.pageSelections ?? {})) {
      if (typeof choice === "string") {
        const profile = profiles.find((p) => p.id === choice);
        const selection: PageSelection = {};
        if (choice === SHARED_PROFILE_ID) {
          // The shared key serves both tiers, so an old shared choice applies to both.
          selection.light = choice;
          selection.complex = choice;
        } else if (profile) {
          selection[tierOf(profile)] = choice;
        }
        if (selection.light || selection.complex) pageSelections[page] = selection;
      } else if (choice && typeof choice === "object") {
        pageSelections[page] = choice as PageSelection;
      }
    }
    return normalizeUserState({ profiles, defaults, pageSelections, speech: record.speech });
  }

  if (typeof record.modelName === "string" && typeof record.apiKeyEncrypted === "string") {
    const migrated: StoredProfile = {
      id: "default",
      name: "Default",
      tier: DEFAULT_MODEL_TIER,
      modelName: record.modelName,
      baseUrl: record.baseUrl ?? "",
      apiKeyEncrypted: record.apiKeyEncrypted,
      updatedAt: record.updatedAt ?? new Date().toISOString(),
      createdAt: record.updatedAt ?? new Date().toISOString(),
    };
    return normalizeUserState({
      profiles: [migrated],
      defaults: { light: null, complex: migrated.id },
      pageSelections: {},
    });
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
    file.users[username] = normalizeUserState(state);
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
