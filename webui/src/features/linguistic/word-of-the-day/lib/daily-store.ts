// src/features/linguistic/word-of-the-day/lib/daily-store.ts
/**
 * Per-user cache of the Word of the Day, so the same settings return the same
 * word for the whole day instead of a new word on every click. Server-only.
 *
 * Stored with the shared user-data store as <user>/word-of-the-day.json:
 *   { days: { "YYYY-MM-DD": { "<settings key>": WotdResponse } } }
 * Only the most recent KEEP_DAYS days are kept, so the file stays small.
 */
import "server-only";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import type { WotdResponse } from "../types";

const NAMESPACE = "word-of-the-day";
const KEEP_DAYS = 30;

interface DailyStore {
  days: Record<string, Record<string, WotdResponse>>;
}

const EMPTY_STORE: DailyStore = { days: {} };

export interface WotdSettings {
  target_language: string;
  native_language: string;
  proficiency: string;
  theme: string;
  custom_instructions: string;
}

/** Stable key for one set of settings. Random choices keep their literal value, so they stay stable too. */
export function settingsKey(settings: WotdSettings): string {
  return JSON.stringify([
    settings.target_language,
    settings.native_language,
    settings.proficiency,
    settings.theme,
    settings.custom_instructions,
  ]);
}

export async function findTodaysWord(day: string, key: string): Promise<WotdResponse | null> {
  const identity = await getCurrentIdentity();
  const store = await readUserData<DailyStore>(identity.username, NAMESPACE, EMPTY_STORE);
  return store.days?.[day]?.[key] ?? null;
}

export async function saveTodaysWord(day: string, key: string, word: WotdResponse): Promise<void> {
  const identity = await getCurrentIdentity();
  await updateUserData<DailyStore>(identity.username, NAMESPACE, EMPTY_STORE, (current) => {
    const days: Record<string, Record<string, WotdResponse>> = { ...(current.days ?? {}) };
    days[day] = { ...(days[day] ?? {}), [key]: word };
    // Keys are YYYY-MM-DD, so a plain sort is chronological.
    const kept = Object.keys(days).sort().slice(-KEEP_DAYS);
    return { days: Object.fromEntries(kept.map((d) => [d, days[d]])) };
  });
}
