/** Plain-words feedback for the colour drills, and the progress summary. Pure. */
import { rowsFor, weekTrend, type StudioRow } from "./results";
import type { Hsl } from "./colour";

/** Words for a match score out of 100. */
export const closenessWord = (score: number) =>
  score >= 90 ? "Almost the same" : score >= 75 ? "Close" : score >= 50 ? "Not far off" : "Quite different";

/** Target to guess difference. Hue wraps round the wheel, so 355 and 5 are 10 apart. */
export function signedGap(key: keyof Hsl, target: Hsl, guess: Hsl): number {
  if (key === "h") return ((guess.h - target.h + 540) % 360) - 180;
  return guess[key] - target[key];
}

const NAMES = { h: "Hue", s: "Saturation", l: "Lightness" } as const;
/** Differences this small count as right on. */
const RIGHT_ON = 3;

/** One line per slider: right on, or how far off and which way, with both numbers. */
export function matchFeedback(target: Hsl, guess: Hsl): string[] {
  return (["h", "s", "l"] as const).map((key) => {
    const gap = signedGap(key, target, guess);
    const off = Math.abs(gap);
    const unit = key === "h" ? "°" : "%";
    const numbers = `target ${target[key]}${unit}, yours ${guess[key]}${unit}`;
    if (off <= RIGHT_ON) return `${NAMES[key]}: right on (${numbers}).`;
    if (key === "h") return `${NAMES[key]}: ${off}° ${gap > 0 ? "past" : "short of"} the target (${numbers}).`;
    return `${NAMES[key]}: ${off}% too ${gap > 0 ? "high" : "low"} (${numbers}).`;
  });
}

/** The hue exactly opposite on the colour wheel. */
export const oppositeHue = (hue: number) => (hue + 180) % 360;

export interface PracticeSummary {
  /** Average over the last 7 days and the 7 days before, in percent. */
  week: { now: number | null; before: number | null };
  /** Today's checks and their average, or null when there are none today. */
  today: { checks: number; percent: number } | null;
  /** Every saved check for this drill. */
  count: number;
}

export function practiceSummary(rows: readonly StudioRow[], today: string, prefix: string): PracticeSummary {
  const mine = rowsFor(rows, prefix);
  const todays = mine.filter((row) => row.day === today);
  const total = todays.reduce((sum, row) => sum + row.total, 0);
  const correct = todays.reduce((sum, row) => sum + row.correct, 0);
  return {
    week: weekTrend(mine, today),
    today: todays.length > 0 && total > 0 ? { checks: todays.length, percent: Math.round((100 * correct) / total) } : null,
    count: mine.length,
  };
}
