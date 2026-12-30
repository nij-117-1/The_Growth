/** One-bar 4/4 rhythms on a sixteenth grid, and tap scoring. Pure. Times are in seconds. */

export const SLOTS = 16;

export interface Pattern {
  level: "Easy" | "Medium" | "Hard";
  /** Sixteenth slots (0-15) that sound. */
  slots: number[];
}

export const PATTERNS: Pattern[] = [
  { level: "Easy", slots: [0, 4, 8, 12] },
  { level: "Easy", slots: [0, 8, 12] },
  { level: "Easy", slots: [0, 4, 8, 10, 12] },
  { level: "Easy", slots: [0, 2, 4, 8, 12] },
  { level: "Easy", slots: [0, 4, 6, 8] },
  { level: "Medium", slots: [0, 2, 4, 6, 8, 12] },
  { level: "Medium", slots: [0, 6, 8, 12] },
  { level: "Medium", slots: [0, 4, 6, 10, 12] },
  { level: "Medium", slots: [2, 6, 10, 12] },
  { level: "Medium", slots: [0, 3, 6, 8, 12] },
  { level: "Hard", slots: [0, 3, 6, 10, 12] },
  { level: "Hard", slots: [0, 1, 2, 4, 8, 11, 14] },
  { level: "Hard", slots: [0, 3, 4, 7, 8, 12, 14] },
  { level: "Hard", slots: [2, 3, 6, 8, 11, 14] },
  { level: "Hard", slots: [0, 4, 5, 6, 10, 13] },
];

export const slotSeconds = (bpm: number) => 60 / bpm / 4;
export const barSeconds = (bpm: number) => slotSeconds(bpm) * SLOTS;
export const onsetTimes = (slots: number[], bpm: number) => slots.map((slot) => slot * slotSeconds(bpm));

/** "1, the and of 2, 3" style wording for screen readers and captions. */
export function describePattern(slots: number[]): string {
  const part = ["", "e of ", "and of ", "a of "];
  return slots.map((slot) => `${part[slot % 4]}${Math.floor(slot / 4) + 1}`).join(", ");
}

/** How far a tap may be from its note and still count: tighter when notes are close together. */
export function hitWindow(expected: number[]): number {
  let gap = Infinity;
  for (let i = 1; i < expected.length; i++) gap = Math.min(gap, expected[i] - expected[i - 1]);
  return Math.max(0.06, Math.min(0.18, gap * 0.6));
}

export interface TapScore {
  /** 0 to 100. */
  score: number;
  hits: number;
  missed: number;
  extra: number;
  /** Average offset of the hits in milliseconds. Positive means late. */
  offsetMs: number;
}

export interface TapPair {
  /** Index into `expected`. */
  note: number;
  /** Index into `taps`. */
  tap: number;
  /** Tap time minus note time, in seconds. Negative means early. */
  offset: number;
}

export interface TapMatch {
  /** Seconds either side of a note that still counts. */
  window: number;
  /** Each note matched to at most one tap, closest pairs first. */
  pairs: TapPair[];
  /** Indexes into `taps` that matched no note. */
  extra: number[];
}

/** Pairs each tap with at most one note, closest pairs first. `expected` and `taps` share a zero. */
export function matchTaps(expected: number[], taps: number[]): TapMatch {
  const window = hitWindow(expected);
  const candidates = expected
    .flatMap((note, n) => taps.map((tap, t) => ({ n, t, offset: tap - note })))
    .filter((pair) => Math.abs(pair.offset) <= window)
    .sort((a, b) => Math.abs(a.offset) - Math.abs(b.offset));
  const usedNotes = new Set<number>();
  const usedTaps = new Set<number>();
  const pairs: TapPair[] = [];
  for (const pair of candidates) {
    if (usedNotes.has(pair.n) || usedTaps.has(pair.t)) continue;
    usedNotes.add(pair.n);
    usedTaps.add(pair.t);
    pairs.push({ note: pair.n, tap: pair.t, offset: pair.offset });
  }
  const extra = taps.map((_, t) => t).filter((t) => !usedTaps.has(t));
  return { window, pairs, extra };
}

export function scoreTaps(expected: number[], taps: number[]): TapScore {
  const { window, pairs, extra } = matchTaps(expected, taps);
  let quality = 0;
  let offset = 0;
  for (const pair of pairs) {
    // Full marks inside the first 30% of the window, then down to half at its edge.
    const distance = Math.abs(pair.offset) / window;
    quality += 1 - 0.5 * Math.max(0, (distance - 0.3) / 0.7);
    offset += pair.offset;
  }
  const hits = pairs.length;
  const extraCount = extra.length;
  const score = expected.length ? Math.round((100 * Math.max(0, quality - extraCount * 0.5)) / expected.length) : 0;
  return { score, hits, missed: expected.length - hits, extra: extraCount, offsetMs: hits ? Math.round((offset / hits) * 1000) : 0 };
}
