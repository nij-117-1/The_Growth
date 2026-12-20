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
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import {
  SentenceHistoryEntrySchema,
  type SentenceHistoryEntry,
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

async function readEntries(username: string): Promise<SentenceHistoryEntry[]> {
  const raw = await readUserData<unknown>(username, NAMESPACE, []);
  if (!Array.isArray(raw)) return [];
  // Drop anything malformed in storage rather than trusting it.
  return raw.flatMap((item) => {
    const parsed = SentenceHistoryEntrySchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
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

/** Stores a freshly generated sentence, newest first, replacing the same key. */
export async function storeSentence(
  parts: SentenceKeyParts,
  result: SentenceResponse
): Promise<void> {
  const identity = await getCurrentIdentity();
  const key = sentenceKey(parts);
  const entries = await readEntries(identity.username);
  const next = [{ key, result }, ...entries.filter((entry) => entry.key !== key)].slice(0, MAX_ENTRIES);
  await writeUserData(identity.username, NAMESPACE, next);
}

/** Every stored sentence for the current user, newest first. */
export async function getSentenceHistoryForCurrentUser(): Promise<SentenceResponse[]> {
  const identity = await getCurrentIdentity();
  return (await readEntries(identity.username)).map((entry) => entry.result);
}
