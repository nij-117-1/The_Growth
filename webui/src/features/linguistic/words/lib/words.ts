/** Pure rules for My Words. The review schedule is the one the Memory question bank uses. */
import { applyReview, isDue } from "../../../learning/memory-questions/lib/review";
import { NewWordSchema, SavedWordSchema, WORDS_MAX, type NewWord, type SavedWord } from "../types";

/** One entry per language and text, ignoring case and spacing. */
export function wordKey(language: string, text: string): string {
  const clean = (value: string) => value.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase();
  return `${clean(language)}::${clean(text)}`;
}

/** Saved data with damaged entries dropped. */
export function readWords(raw: unknown): SavedWord[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    const parsed = SavedWordSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

/**
 * Adds words, newest first. A word already saved is left as it is, so its review history
 * is not reset. A new word is due straight away.
 */
export function addWords(words: SavedWord[], incoming: NewWord[], now: Date, createId: () => string): SavedWord[] {
  const known = new Set(words.map((word) => wordKey(word.language, word.text)));
  const added: SavedWord[] = [];
  for (const item of incoming) {
    const parsed = NewWordSchema.safeParse(item);
    if (!parsed.success) continue;
    const key = wordKey(parsed.data.language, parsed.data.text);
    if (known.has(key)) continue;
    known.add(key);
    added.push({
      ...parsed.data,
      id: createId(),
      box: 0,
      dueAt: now.toISOString(),
      timesAsked: 0,
      timesCorrect: 0,
      lastAskedAt: null,
      createdAt: now.toISOString(),
    });
  }
  if (words.length + added.length > WORDS_MAX) {
    throw new Error(`You can keep up to ${WORDS_MAX} words. Remove some you know well first.`);
  }
  return [...added, ...words];
}

/** Records one review answer. An answer for a word that is not due does not move it later. */
export function answerWord(words: SavedWord[], id: string, correct: boolean, now: Date): SavedWord[] {
  return words.map((word) =>
    word.id === id ? { ...word, ...applyReview(word, correct, now, !isDue(word, now)) } : word,
  );
}

/** Due words of one language, the longest overdue first. */
export function dueWords(words: SavedWord[], language: string, now: Date): SavedWord[] {
  const target = language.trim().toLowerCase();
  return words
    .filter((word) => word.language.trim().toLowerCase() === target && isDue(word, now))
    .sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt));
}
