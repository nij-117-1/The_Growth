// src/features/practice/clarity-trainer/lib/cuts.ts
/**
 * Filler words that can be cut, found on the device with a short fixed list. Pure, and no model call,
 * so the writing box can mark them as the user types. The model's own filler list (in the feedback)
 * is separate and can be longer.
 */

/** Conservative list: words that rarely carry meaning in a short spoken answer. */
export const FILLER_PHRASES = ["um", "uh", "er", "erm", "basically", "actually", "literally", "you know", "kind of", "sort of"] as const;

export interface FillerCount {
  /** The filler as it appears in the list, lower case. */
  word: string;
  count: number;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Matches any filler as a whole word or phrase, ignoring case. The phrases are the only capture group. */
const FILLER_PATTERN = new RegExp(`\\b(${FILLER_PHRASES.map((phrase) => phrase.split(" ").map(escapeRegExp).join("\\s+")).join("|")})\\b`, "gi");

/** Counts each filler in the text, most frequent first, then alphabetical. */
export function findFillers(text: string): FillerCount[] {
  const counts = new Map<string, number>();
  for (const match of text.matchAll(FILLER_PATTERN)) {
    const word = match[1].toLowerCase().replace(/\s+/g, " ");
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word));
}

export interface TextPart {
  text: string;
  filler: boolean;
}

/**
 * Splits the text into runs, marking the fillers. Joining the parts gives back the original text,
 * so the marked answer shows exactly what the user wrote.
 */
export function markFillers(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const match of text.matchAll(FILLER_PATTERN)) {
    const start = match.index ?? 0;
    if (start > last) parts.push({ text: text.slice(last, start), filler: false });
    parts.push({ text: match[0], filler: true });
    last = start + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), filler: false });
  return parts;
}
