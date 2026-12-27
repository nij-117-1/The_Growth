// src/features/utilities/text-to-speech/lib/store.ts
/** Per-user storage for the read-aloud history. Server-only. */
import "server-only";
import { readUserData, updateUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import { addEntry, normalizeHistory, type SpeechEntry } from "./history";

const NAMESPACE = "text-to-speech";

export async function loadHistory(username: string): Promise<SpeechEntry[]> {
  return normalizeHistory(await readUserData<unknown>(username, NAMESPACE, []));
}

export async function saveHistory(username: string, entries: SpeechEntry[]): Promise<void> {
  await writeUserData(username, NAMESPACE, entries);
}

/** Adds one entry under the file lock, so two quick conversions cannot drop each other's entry. */
export async function appendHistory(username: string, entry: SpeechEntry): Promise<SpeechEntry[]> {
  return updateUserData<SpeechEntry[]>(username, NAMESPACE, [], (current) => addEntry(normalizeHistory(current), entry));
}
