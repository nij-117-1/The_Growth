/** Saved Idea Mixer work for the "Your saved mixes" list. No I/O: the page passes the saved attempts in. */
import type { Attempt } from "../../types";

export const MIXER_EXERCISE_ID = "create-mixer";

export interface MixRecord {
  id: string;
  /** The task the save was made for, for example: Combine “kite” and “museum” into one new idea. */
  task: string;
  /** The idea as written, shortened for the list. */
  idea: string;
}

/** Shortens text to one line for the list, with an ellipsis when it is cut. */
export function excerpt(text: string, max = 140): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

/** Newest first. Only Idea Mixer saves that have some idea text. */
export function recentMixes(attempts: Attempt[], limit = 5): MixRecord[] {
  return attempts
    .filter((item) => item.exerciseId === MIXER_EXERCISE_ID && item.response.trim().length > 0)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, limit)
    .map((item) => ({ id: item.id, task: excerpt(item.prompt, 120), idea: excerpt(item.response) }));
}
