// src/features/ai/actions/settings.ts
"use server";

/**
 * Admin-only server actions for the shared AI key. Users manage their own model profiles in
 * actions/profiles.ts. The key is accepted here, encrypted, and never returned.
 */
import { revalidatePath } from "next/cache";
import { recordAudit } from "@/features/auth/lib/audit";
import { getCurrentIdentity, isAdmin } from "../lib/llm";
import { buildStoredConfig, deleteSharedConfig, getSharedConfig, saveSharedConfig, type StoredAiConfig } from "../lib/store";
import type { AiSettingsInput, SharedAiSettingsView } from "../types";

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };

function toView(config: StoredAiConfig | null): SharedAiSettingsView {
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

/** Admin only: reads the shared configuration (no key value). */
export async function getSharedAiSettings(): Promise<ActionResult<SharedAiSettingsView>> {
  const identity = await getCurrentIdentity();
  if (!isAdmin(identity)) return { ok: false, error: "Admins only." };
  return { ok: true, data: toView(await getSharedConfig()) };
}

/** Admin only: sets the shared key that users can select as a profile, and that is used when they have none. */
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
    await recordAudit({ actor: identity.username, action: "Saved the shared AI key", target: stored.modelName });
    revalidatePath("/admin/settings");
    return { ok: true, data: toView(stored) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not save shared AI settings." };
  }
}

/** Admin only: removes the shared key. Users must then supply their own profiles. */
export async function clearSharedAiSettings(): Promise<ActionResult> {
  const identity = await getCurrentIdentity();
  if (!isAdmin(identity)) return { ok: false, error: "Admins only." };
  await deleteSharedConfig();
  await recordAudit({ actor: identity.username, action: "Removed the shared AI key" });
  revalidatePath("/admin/settings");
  return { ok: true, data: undefined };
}
