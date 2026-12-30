// src/features/utilities/text-to-speech/lib/follow.ts
/** Helpers for the follow-along view: a rough time left and the sample texts people can try. Pure. */

/** Average speaking pace of a browser voice at 1×. Used only for the estimate shown to the user. */
export const WORDS_PER_MINUTE = 150;

export const SAMPLE_TEXTS: readonly { title: string; text: string }[] = [
  {
    title: "Morning note",
    text: "Good morning. Your meeting starts at ten, and the train leaves at quarter past nine. Take the umbrella, because rain is expected after lunch.",
  },
  {
    title: "Short passage",
    text: "A walk along the harbour takes about forty minutes. The path is flat, the benches are every few hundred metres, and the coffee stand by the old lighthouse opens at eight.",
  },
];

export function wordCount(parts: readonly string[]): number {
  return parts.reduce((total, part) => {
    const words = part.trim();
    return total + (words ? words.split(/\s+/).length : 0);
  }, 0);
}

/** Rough spoken length, in seconds, of the passages from `fromIndex` onward at the given speed. */
export function estimateSecondsLeft(parts: readonly string[], fromIndex: number, rate: number): number {
  const rest = parts.slice(Math.max(0, fromIndex));
  if (rest.length === 0 || !(rate > 0)) return 0;
  return Math.round((wordCount(rest) / WORDS_PER_MINUTE) * 60 / rate);
}

/** "45 s", "2 min" or "1 min 5 s". */
export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  if (total < 60) return `${total} s`;
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return rest ? `${minutes} min ${rest} s` : `${minutes} min`;
}
