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
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { inMasterSubjectScope } from "@/features/master-subject/lib/scope";
import { WotdResponseSchema, type WotdResponse } from "../types";

const NAMESPACE = "word-of-the-day";
const KEEP_DAYS = 90;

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

async function readDays(): Promise<DailyStore["days"]> {
  const identity = await getCurrentIdentity();
  const store = await readUserData<DailyStore>(identity.username, NAMESPACE, EMPTY_STORE);
  return store?.days ?? {};
}

export async function findTodaysWord(day: string, key: string): Promise<WotdResponse | null> {
  const parsed = WotdResponseSchema.safeParse((await readDays())[day]?.[key]);
  return parsed.success ? parsed.data : null;
}

/**
 * Earlier words for the active master subject, newest day first, each word once.
 * Damaged entries are skipped.
 */
export async function getPastWordsForCurrentUser(): Promise<WotdResponse[]> {
  const identity = await getCurrentIdentity();
  const [days, scope] = await Promise.all([readDays(), getMasterSubjectScope(identity.username)]);
  const seen = new Set<string>();
  const words: WotdResponse[] = [];
  for (const day of Object.keys(days).sort().reverse()) {
    for (const entry of Object.values(days[day] ?? {}).reverse()) {
      const parsed = WotdResponseSchema.safeParse(entry);
      if (!parsed.success) continue;
      const word = { ...parsed.data, date: parsed.data.date ?? day };
      if (scope.activeId !== null && !inMasterSubjectScope(word, scope)) continue;
      const id = `${word.target_language ?? ""}|${word.word.toLowerCase()}`;
      if (seen.has(id)) continue;
      seen.add(id);
      words.push(word);
    }
  }
  return words;
}

/** Saves the word unless one is already stored for this key, and returns the stored one. */
export async function saveTodaysWord(day: string, key: string, word: WotdResponse): Promise<WotdResponse> {
  const identity = await getCurrentIdentity();
  let stored = word;
  await updateUserData<DailyStore>(identity.username, NAMESPACE, EMPTY_STORE, (current) => {
    const days: DailyStore["days"] = { ...(current.days ?? {}) };
    stored = days[day]?.[key] ?? word;
    days[day] = { ...(days[day] ?? {}), [key]: stored };
    // Keys are YYYY-MM-DD, so a plain sort is chronological.
    const kept = Object.keys(days).sort().slice(-KEEP_DAYS);
    return { days: Object.fromEntries(kept.map((d) => [d, days[d]])) };
  });
  return stored;
}
