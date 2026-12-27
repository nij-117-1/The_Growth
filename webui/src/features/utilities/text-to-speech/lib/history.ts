// src/features/utilities/text-to-speech/lib/history.ts
/** Recent read-aloud requests. Only the text and voice are kept; speech is generated again on demand. Pure. */

export interface SpeechEntry {
  id: string;
  text: string;
  voice: string;
  createdAt: string;
}

export const HISTORY_LIMIT = 30;
export const MAX_SPEECH_CHARS = 4000;

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

export function newEntryId(now: number = Date.now()): string {
  return `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function normalizeHistory(value: unknown): SpeechEntry[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item): SpeechEntry[] => {
    if (!item || typeof item !== "object") return [];
    const raw = item as Partial<Record<keyof SpeechEntry, unknown>>;
    if (typeof raw.id !== "string" || typeof raw.text !== "string") return [];
    return [
      {
        id: raw.id,
        text: raw.text,
        voice: typeof raw.voice === "string" ? raw.voice : "",
        createdAt: typeof raw.createdAt === "string" ? raw.createdAt : new Date(0).toISOString(),
      },
    ];
  });
}

export function addEntry(entries: SpeechEntry[], entry: SpeechEntry): SpeechEntry[] {
  // Reading the same text with the same voice again moves it to the top instead of repeating it.
  const rest = entries.filter((item) => item.text !== entry.text || item.voice !== entry.voice);
  return [entry, ...rest].slice(0, HISTORY_LIMIT);
}

export function makeEntry(input: Pick<SpeechEntry, "text" | "voice">, now: Date = new Date()): SpeechEntry {
  return { ...input, id: newEntryId(now.getTime()), createdAt: now.toISOString() };
}

/** Returns an error message, or null when the text can be read aloud. */
export function validateSpeechText(text: string): string | null {
  if (!text.trim()) return "Type some text to read aloud.";
  if (text.length > MAX_SPEECH_CHARS) return `Keep the text under ${MAX_SPEECH_CHARS} characters.`;
  return null;
}
