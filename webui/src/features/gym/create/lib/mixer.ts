/** Words for the Idea Mixer. No I/O; randomness is passed in so it can be tested. */

export const WORDS = [
  "umbrella", "library", "bicycle", "kitchen", "pillow", "alarm clock", "garden", "phone booth",
  "board game", "bus stop", "lamp", "diary", "backpack", "bakery", "mirror", "kite",
  "museum", "toothbrush", "tent", "radio", "staircase", "teapot", "map", "aquarium",
  "ladder", "postcard", "drum", "greenhouse", "shoe", "lighthouse", "market", "blanket",
];

export type Pair = [string, string];

export const DEFAULT_PAIR: Pair = [WORDS[0], WORDS[1]];

/** A word that is not in `avoid`. `random` returns a number from 0 up to 1. */
export function pickWord(avoid: string[], random: () => number = Math.random): string {
  const choices = WORDS.filter((word) => !avoid.includes(word));
  return choices[Math.floor(random() * choices.length)];
}

export function pickPair(previous: Pair, random: () => number = Math.random): Pair {
  const first = pickWord(previous, random);
  return [first, pickWord([...previous, first], random)];
}

export const mixerTask = ([first, second]: Pair) => `Combine “${first.trim()}” and “${second.trim()}” into one new idea.`;

/** Same limit as the word boxes on the Mixer screen. */
export const MAX_WORD = 40;

/**
 * Checks a pair written by the AI before it is shown. Returns the cleaned pair, or null when it
 * is not usable: a word is blank or too long, the two words match, or a word was in the last pair.
 */
export function cleanPair(raw: { first: string; second: string }, previous: Pair): Pair | null {
  const first = raw.first.trim();
  const second = raw.second.trim();
  if (!first || !second || first.length > MAX_WORD || second.length > MAX_WORD) return null;
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  if (same(first, second)) return null;
  if (previous.some((word) => same(word, first) || same(word, second))) return null;
  return [first, second];
}
