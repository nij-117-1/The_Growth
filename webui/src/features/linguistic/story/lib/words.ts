/** Choosing saved words for a story, and finding which ones it used. Pure. */
export interface KnownWord {
  language: string;
  text: string;
  meaning: string;
  box: number;
}

/** A random few from the least learned words of one language. */
export function pickStoryWords<W extends KnownWord>(words: readonly W[], language: string, count = 12, random = Math.random): W[] {
  const target = language.trim().toLowerCase();
  const pool = words
    // Long entries are whole sentences, which do not fit into a new story.
    .filter((word) => word.language.trim().toLowerCase() === target && word.text.length <= 40)
    .sort((a, b) => a.box - b.box)
    .slice(0, count * 3);
  return pool
    .map((word) => ({ word, order: random() }))
    .sort((a, b) => a.order - b.order)
    .slice(0, count)
    .map(({ word }) => word);
}

/** Checked in code, so the page never claims a word the story does not contain. */
export function usedWords<W extends KnownWord>(words: readonly W[], story: string): W[] {
  const text = story.normalize("NFC").toLocaleLowerCase();
  return words.filter((word) => text.includes(word.text.normalize("NFC").toLocaleLowerCase()));
}
