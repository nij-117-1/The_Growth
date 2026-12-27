"use server";

// src/features/utilities/text-to-speech/actions.ts
/** Server actions for the read-aloud history. Scoped to the signed-in user. */
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { makeEntry, validateSpeechText, type ActionResult, type SpeechEntry } from "./lib/history";
import { appendHistory, loadHistory, saveHistory } from "./lib/store";

function failure(cause: unknown, fallback: string): { ok: false; error: string } {
  return { ok: false, error: cause instanceof Error ? cause.message : fallback };
}

export async function loadSpeechHistory(): Promise<ActionResult<SpeechEntry[]>> {
  try {
    const { username } = await getCurrentIdentity();
    return { ok: true, data: await loadHistory(username) };
  } catch (cause) {
    return failure(cause, "Recent speech could not be loaded.");
  }
}

export async function recordSpeech(input: { text: string; voice: string }): Promise<ActionResult<SpeechEntry[]>> {
  const problem = validateSpeechText(input.text);
  if (problem) return { ok: false, error: problem };
  try {
    const { username } = await getCurrentIdentity();
    const entry = makeEntry({ text: input.text, voice: input.voice.slice(0, 200) });
    return { ok: true, data: await appendHistory(username, entry) };
  } catch (cause) {
    return failure(cause, "Speech could not be saved to history.");
  }
}

export async function clearSpeechHistory(): Promise<ActionResult<SpeechEntry[]>> {
  try {
    const { username } = await getCurrentIdentity();
    await saveHistory(username, []);
    return { ok: true, data: [] };
  } catch (cause) {
    return failure(cause, "History could not be cleared.");
  }
}
