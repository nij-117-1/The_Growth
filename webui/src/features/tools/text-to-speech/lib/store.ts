// src/features/tools/text-to-speech/lib/store.ts
/** Per-user storage for the read-aloud history. Server-only. */
import "server-only";
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import { addEntry, normalizeHistory, type SpeechEntry } from "./history";

const NAMESPACE = "text-to-speech";

export async function loadHistory(username: string): Promise<SpeechEntry[]> {
  return normalizeHistory(await readUserData<unknown>(username, NAMESPACE, []));
}

export async function saveHistory(username: string, entries: SpeechEntry[]): Promise<void> {
  await writeUserData(username, NAMESPACE, entries);
}

export async function appendHistory(username: string, entry: SpeechEntry): Promise<SpeechEntry[]> {
  const next = addEntry(await loadHistory(username), entry);
  await saveHistory(username, next);
  return next;
}
