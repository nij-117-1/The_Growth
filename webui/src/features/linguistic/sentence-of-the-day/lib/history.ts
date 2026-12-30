// src/features/linguistic/sentence-of-the-day/lib/history.ts
/**
 * Per-user store of generated sentences, kept on the server (user-data store).
 *
 * "Daily" means one sentence per day and option set: a request whose key is already
 * stored returns that sentence without calling the model, so refreshing or re-submitting
 * on the same day shows the same sentence. The stored list also lets the learner revisit
 * earlier sentences. Server-only: never import this from a client component.
 */
import "server-only";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import {
  SentenceHistoryEntrySchema,
  type SentenceResponse,
} from "../types";

const NAMESPACE = "sentence-of-the-day";
const MAX_ENTRIES = 60;

interface SentenceKeyParts {
  date: string;
  targetLanguage: string;
  nativeLanguage: string;
  contextSetting: string;
  complexityLevel: string;
}

/** Stable key for one day, language pair, and option set. */
function sentenceKey(parts: SentenceKeyParts): string {
  return [parts.date, parts.targetLanguage, parts.nativeLanguage, parts.contextSetting, parts.complexityLevel]
    .map((part) => part.trim().toLowerCase())
    .join("|");
}

// Drop anything malformed in storage rather than trusting it.
function parseEntries(raw: unknown) {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    const parsed = SentenceHistoryEntrySchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

async function readEntries(username: string) {
  return parseEntries(await readUserData<unknown>(username, NAMESPACE, []));
}

/** The sentence already generated for this day and option set, if any. */
export async function findStoredSentence(
  parts: SentenceKeyParts
): Promise<SentenceResponse | null> {
  const identity = await getCurrentIdentity();
  const key = sentenceKey(parts);
  const entries = await readEntries(identity.username);
  return entries.find((entry) => entry.key === key)?.result ?? null;
}

/**
 * Stores a freshly generated sentence, newest first, and returns the one to show. If another
 * request stored the same key first (two tabs), that sentence wins, so the daily pick is stable.
 */
export async function storeSentence(
  parts: SentenceKeyParts,
  result: SentenceResponse
): Promise<SentenceResponse> {
  const identity = await getCurrentIdentity();
  const key = sentenceKey(parts);
  let kept = result;
  await updateUserData<unknown>(identity.username, NAMESPACE, [], (raw) => {
    const entries = parseEntries(raw);
    const existing = entries.find((entry) => entry.key === key);
    if (existing) {
      kept = existing.result;
      return entries;
    }
    return [{ key, result }, ...entries].slice(0, MAX_ENTRIES);
  });
  return kept;
}

/**
 * Marks the stored sentence with this date and text as said from memory on `today`. The first
 * mark is kept, so a second press does not move the day. Returns null if no such sentence is
 * stored for the current user.
 */
export async function markSentencePractisedForCurrentUser(
  target: { date: string; targetSentence: string },
  today: string
): Promise<SentenceResponse | null> {
  const identity = await getCurrentIdentity();
  let marked: SentenceResponse | null = null;
  await updateUserData<unknown>(identity.username, NAMESPACE, [], (raw) => {
    const entries = parseEntries(raw);
    const index = entries.findIndex(
      (entry) => entry.result.date === target.date && entry.result.target_sentence === target.targetSentence
    );
    if (index === -1) return entries;
    const current = entries[index].result;
    const next: SentenceResponse = { ...current, practised_on: current.practised_on || today };
    marked = next;
    return entries.map((entry, position) => (position === index ? { ...entry, result: next } : entry));
  });
  return marked;
}

/** Every stored sentence for the current user, newest first. */
export async function getSentenceHistoryForCurrentUser(): Promise<SentenceResponse[]> {
  const identity = await getCurrentIdentity();
  return (await readEntries(identity.username)).map((entry) => entry.result);
}
