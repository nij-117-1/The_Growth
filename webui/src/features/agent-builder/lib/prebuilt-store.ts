// src/features/agent-builder/lib/prebuilt-store.ts
/**
 * Which prebuilt agents each user has switched on (all but the always-on ones start off), and the
 * model and system prompt they chose for them. Server only.
 */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { ALWAYS_ON_IDS } from "../prebuilt/types";

const NAMESPACE = "agent-builder.prebuilt";

interface State {
  enabled: string[];
}

export async function enabledPrebuiltIds(username: string): Promise<Set<string>> {
  const state = await readUserData<Partial<State>>(username, NAMESPACE, {});
  return new Set([...ALWAYS_ON_IDS, ...(Array.isArray(state.enabled) ? state.enabled : [])]);
}

export async function setPrebuiltEnabled(username: string, id: string, enabled: boolean): Promise<void> {
  await updateUserData<Partial<State>>(username, NAMESPACE, {}, (current) => {
    const ids = new Set(Array.isArray(current.enabled) ? current.enabled : []);
    if (enabled) ids.add(id);
    else ids.delete(id);
    return { enabled: [...ids] };
  });
}

const SETTINGS = "agent-builder.prebuilt-settings";

export interface PrebuiltSettings {
  /** Empty follows the Chat page's model. */
  profileId: string;
  /** Empty keeps the app's own system prompt. */
  instructions: string;
  updatedAt: string;
}

function normalizeSettings(value: unknown): PrebuiltSettings {
  const raw = (value && typeof value === "object" ? value : {}) as Partial<Record<keyof PrebuiltSettings, unknown>>;
  const text = (field: unknown) => (typeof field === "string" ? field : "");
  return { profileId: text(raw.profileId), instructions: text(raw.instructions), updatedAt: text(raw.updatedAt) };
}

export async function prebuiltSettings(username: string, id: string): Promise<PrebuiltSettings> {
  return normalizeSettings((await readUserData<Record<string, unknown>>(username, SETTINGS, {}))[id]);
}

export async function setPrebuiltSettings(username: string, id: string, settings: PrebuiltSettings): Promise<void> {
  await updateUserData<Record<string, unknown>>(username, SETTINGS, {}, (current) => ({ ...current, [id]: settings }));
}
