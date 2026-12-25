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
