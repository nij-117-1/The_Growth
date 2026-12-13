// src/features/ai/actions/settings.ts
"use server";

/**
 * Server actions for AI credentials. API keys are accepted here, encrypted,
 * and never returned. Clients only receive AiSettingsView objects.
 */
import { revalidatePath } from "next/cache";
import { getCurrentIdentity, getAiStatusForUser, isAdmin } from "../lib/llm";
import {
  buildStoredConfig,
  deleteSharedConfig,
  deleteUserConfig,
  getSharedConfig,
  getUserConfig,
  saveSharedConfig,
  saveUserConfig,
  type StoredAiConfig,
} from "../lib/store";
import type { AiSettingsInput, AiSettingsView, AiStatus, SharedAiSettingsView } from "../types";

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };

function toView(config: StoredAiConfig | null): AiSettingsView {
  if (!config) return { modelName: "", baseUrl: "", hasApiKey: false, updatedAt: null };
  return {
    modelName: config.modelName,
    baseUrl: config.baseUrl,
    hasApiKey: Boolean(config.apiKeyEncrypted),
    updatedAt: config.updatedAt,
  };
}

function validateInput(input: AiSettingsInput, requireKey: boolean): string | null {
  if (!input.modelName?.trim()) return "Model name is required.";
  if (input.baseUrl && !/^https?:\/\//i.test(input.baseUrl.trim())) {
    return "Base URL must start with http:// or https://.";
  }
  if (requireKey && !input.apiKey?.trim()) return "API key is required.";
  return null;
}

/** Saves the signed-in user's own AI configuration. Omitting apiKey keeps the stored key. */
export async function saveMyAiSettings(input: AiSettingsInput): Promise<ActionResult<AiSettingsView>> {
  try {
    const identity = await getCurrentIdentity();
    const existing = await getUserConfig(identity.username);
    const keepKey = !input.apiKey?.trim();
    const error = validateInput(input, !existing);
    if (error) return { ok: false, error };
    if (keepKey && !existing) return { ok: false, error: "API key is required." };

    const apiKey = keepKey && existing ? null : input.apiKey!.trim();
    const stored = apiKey
      ? buildStoredConfig({ modelName: input.modelName.trim(), baseUrl: input.baseUrl.trim(), apiKey })
      : { ...existing!, modelName: input.modelName.trim(), baseUrl: input.baseUrl.trim(), updatedAt: new Date().toISOString() };

    await saveUserConfig(identity.username, stored);
    revalidatePath("/settings/ai");
    return { ok: true, data: toView(stored) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not save AI settings." };
  }
}

export async function getMyAiSettings(): Promise<ActionResult<{ settings: AiSettingsView; status: AiStatus }>> {
  try {
    const identity = await getCurrentIdentity();
    const config = await getUserConfig(identity.username);
    const status = await getAiStatusForUser(identity.username);
    return { ok: true, data: { settings: toView(config), status } };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not load AI settings." };
  }
}

export async function clearMyAiSettings(): Promise<ActionResult> {
  try {
    const identity = await getCurrentIdentity();
    await deleteUserConfig(identity.username);
    revalidatePath("/settings/ai");
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not clear AI settings." };
  }
}

/** Admin only: reads the shared configuration (no key value). */
export async function getSharedAiSettings(): Promise<ActionResult<SharedAiSettingsView>> {
  const identity = await getCurrentIdentity();
  if (!isAdmin(identity)) return { ok: false, error: "Admins only." };
  return { ok: true, data: toView(await getSharedConfig()) };
}

/** Admin only: sets the shared key that users without their own key fall back to. */
export async function saveSharedAiSettings(input: AiSettingsInput): Promise<ActionResult<SharedAiSettingsView>> {
  try {
    const identity = await getCurrentIdentity();
    if (!isAdmin(identity)) return { ok: false, error: "Admins only." };
    const existing = await getSharedConfig();
    const error = validateInput(input, !existing);
    if (error) return { ok: false, error };

    const apiKey = input.apiKey?.trim();
    const stored = apiKey
      ? buildStoredConfig({ modelName: input.modelName.trim(), baseUrl: input.baseUrl.trim(), apiKey })
      : { ...existing!, modelName: input.modelName.trim(), baseUrl: input.baseUrl.trim(), updatedAt: new Date().toISOString() };

    await saveSharedConfig(stored);
    revalidatePath("/admin/settings");
    return { ok: true, data: toView(stored) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not save shared AI settings." };
  }
}

/** Admin only: removes the shared key. Users must then supply their own. */
export async function clearSharedAiSettings(): Promise<ActionResult> {
  const identity = await getCurrentIdentity();
  if (!isAdmin(identity)) return { ok: false, error: "Admins only." };
  await deleteSharedConfig();
  revalidatePath("/admin/settings");
  return { ok: true, data: undefined };
}
