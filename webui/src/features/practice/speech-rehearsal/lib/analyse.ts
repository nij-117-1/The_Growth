/** Rough delivery measures for one rehearsal. Pure, so it runs in plain Node. */

export const LONG_PAUSE_SECONDS = 2;
const WINDOW_SECONDS = 0.05;

/** Lengths (seconds) of quiet stretches of 2 seconds or more, between the first and last sound. */
export function longPauses(samples: Float32Array, sampleRate: number): number[] {
  const size = Math.max(1, Math.round(sampleRate * WINDOW_SECONDS));
  const levels: number[] = [];
  for (let start = 0; start + size <= samples.length; start += size) {
    let sum = 0;
    for (let i = start; i < start + size; i++) sum += samples[i] * samples[i];
    levels.push(Math.sqrt(sum / size));
  }
  if (!levels.length) return [];
  // Quiet is relative to this recording's own loud parts, with a floor for near-silent input.
  const loud = [...levels].sort((a, b) => a - b)[Math.floor(levels.length * 0.9)];
  const limit = Math.max(0.005, loud * 0.1);
  const pauses: number[] = [];
  let quiet = 0;
  let heard = false;
  for (const level of levels) {
    if (level < limit) quiet += 1;
    else {
      const seconds = (quiet * size) / sampleRate;
      if (heard && seconds >= LONG_PAUSE_SECONDS) pauses.push(Math.round(seconds * 10) / 10);
      heard = true;
      quiet = 0;
    }
  }
  return pauses;
}

export function wordsPerMinute(words: number, seconds: number): number | null {
  return seconds >= 5 && words > 0 ? Math.round((words * 60) / seconds) : null;
}

// Only words that are almost always fillers. "Like" and "so" are too often real words.
const FILLERS = ["um", "umm", "uh", "uhh", "er", "erm", "you know", "i mean", "sort of", "kind of", "basically", "actually"];

export function countFillers(text: string): { word: string; count: number }[] {
  const clean = ` ${text.toLowerCase().replace(/[^a-z']+/g, "  ")} `;
  return FILLERS.map((word) => ({ word, count: clean.split(` ${word.replace(" ", "  ")} `).length - 1 }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count);
}

export const formatSeconds = (total: number) => `${Math.floor(total / 60)}:${String(Math.round(total) % 60).padStart(2, "0")}`;
