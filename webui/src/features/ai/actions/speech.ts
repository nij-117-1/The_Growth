// src/features/ai/actions/speech.ts
"use server";

/**
 * Server actions for the text-to-speech and transcription endpoints in AI Settings.
 * Keys are encrypted on save and never returned.
 */
import { revalidatePath } from "next/cache";
import { getCurrentIdentity, resolveProfile } from "../lib/llm";
import { getUserState, updateUserState, type SpeechKind, type StoredSpeechConfig } from "../lib/store";
import { encryptSecret } from "../lib/crypto";
import type { SpeechConfigInput, SpeechConfigView, SpeechSettingsView } from "../types";

export type SpeechActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };

const KINDS: SpeechKind[] = ["tts", "transcription"];

function failure(error: unknown, fallback: string): { ok: false; error: string } {
  return { ok: false, error: error instanceof Error ? error.message : fallback };
}

async function viewFor(username: string, kind: SpeechKind, fallbackConfigured: boolean): Promise<SpeechConfigView> {
  const state = await getUserState(username);
  const saved = state.speech?.[kind];
  const baseUrl = saved?.baseUrl ?? "";
  const model = saved?.model ?? "";
  const voice = saved?.voice ?? "";
  const hasApiKey = Boolean(saved?.apiKeyEncrypted);
  const usesChatFallback = !baseUrl || !hasApiKey;
  const configured = Boolean(model) && (kind === "transcription" || Boolean(voice)) && (Boolean(baseUrl) || fallbackConfigured) && (hasApiKey || fallbackConfigured);
  return { customEndpoint: Boolean(baseUrl), model, voice, hasApiKey, configured, usesChatFallback };
}

/** The user's speech settings, without secrets. */
export async function getSpeechSettings(): Promise<SpeechActionResult<SpeechSettingsView>> {
  try {
    const identity = await getCurrentIdentity();
    const fallback = await resolveProfile(identity.username, null);
    const fallbackConfigured = Boolean(fallback);
    return {
      ok: true,
      data: {
        tts: await viewFor(identity.username, "tts", fallbackConfigured),
        transcription: await viewFor(identity.username, "transcription", fallbackConfigured),
      },
    };
  } catch (error) {
    return failure(error, "Could not load speech settings.");
  }
}

function validateInput(kind: SpeechKind, input: SpeechConfigInput): string | null {
  const baseUrl = input.baseUrl?.trim() ?? "";
  if (baseUrl && !/^https?:\/\//i.test(baseUrl)) return "Base URL must start with http:// or https://.";
  if (!input.model.trim()) return "Model name is required.";
  if (kind === "tts" && !input.voice.trim()) return "Voice is required for text to speech.";
  if (input.model.length > 200 || input.voice.length > 100) return "Model or voice name is too long.";
  return null;
}

/** Saves one speech connection. An empty API key keeps the saved one. */
export async function saveSpeechSettings(kind: SpeechKind, input: SpeechConfigInput): Promise<SpeechActionResult> {
  try {
    if (!KINDS.includes(kind)) return { ok: false, error: "Unknown speech setting." };
    const identity = await getCurrentIdentity();
    const problem = validateInput(kind, input);
    if (problem) return { ok: false, error: problem };

    const state = await getUserState(identity.username);
    const saved = state.speech?.[kind];
    const apiKey = input.apiKey.trim();
    if (!apiKey && !saved?.apiKeyEncrypted) {
      const fallback = await resolveProfile(identity.username, null);
      if (!fallback) return { ok: false, error: "Enter an API key, or add a model profile to use its key." };
    }

    const stored: StoredSpeechConfig = {
      // An omitted base URL keeps the saved one.
      baseUrl: input.baseUrl === undefined ? saved?.baseUrl ?? "" : input.baseUrl.trim(),
      model: input.model.trim(),
      voice: kind === "tts" ? input.voice.trim() : "",
      apiKeyEncrypted: apiKey ? encryptSecret(apiKey) : saved?.apiKeyEncrypted ?? "",
      updatedAt: new Date().toISOString(),
    };
    await updateUserState(identity.username, (s) => {
      s.speech = { ...(s.speech ?? {}), [kind]: stored };
    });
    revalidatePath("/settings/ai");
    return { ok: true, data: undefined };
  } catch (error) {
    return failure(error, "Could not save speech settings.");
  }
}

/** Removes one speech connection. The chat profile is used again. */
export async function clearSpeechSettings(kind: SpeechKind): Promise<SpeechActionResult> {
  try {
    const identity = await getCurrentIdentity();
    await updateUserState(identity.username, (s) => {
      if (s.speech) delete s.speech[kind];
    });
    revalidatePath("/settings/ai");
    return { ok: true, data: undefined };
  } catch (error) {
    return failure(error, "Could not clear speech settings.");
  }
}
