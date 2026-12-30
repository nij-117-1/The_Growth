// src/features/practice/extempore/lib/progress.ts
/**
 * Progress from your saved takes: how many you have, and your average beside the AI's over the
 * latest takes that have both a self-rating and an AI rating. Pure, so it runs in plain Node.
 */
import { aiScores, averageOf } from "./rating";
import type { ExtemporeTake } from "./take";

/** How many of the latest rated takes the averages cover. */
export const PROGRESS_WINDOW = 5;

export interface Progress {
  /** All takes kept, including earlier rehearsals. */
  takes: number;
  /** Takes with both a self-rating and an AI rating, up to PROGRESS_WINDOW. */
  compared: number;
  /** Your average out of 5 over those takes, or null when none. */
  you: number | null;
  /** The AI's average out of 5 over those takes, or null when none. */
  ai: number | null;
}

const mean = (values: number[]): number | null => {
  if (!values.length) return null;
  return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10;
};

export function progressSummary(takes: ExtemporeTake[], windowSize = PROGRESS_WINDOW): Progress {
  const pairs = [...takes]
    .sort((a, b) => b.at.localeCompare(a.at))
    .flatMap((take) => {
      if (take.legacy || !take.self || !take.ai) return [];
      const you = averageOf(take.self.scores);
      const ai = averageOf(aiScores(take.ai.rating));
      return you === null || ai === null ? [] : [{ you, ai }];
    })
    .slice(0, windowSize);

  return {
    takes: takes.length,
    compared: pairs.length,
    you: mean(pairs.map((pair) => pair.you)),
    ai: mean(pairs.map((pair) => pair.ai)),
  };
}
