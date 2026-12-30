// src/features/learning/challenges/lib/levels.ts
/** Pure helpers for stepping the learner's level up. No server imports, so tests run in plain Node. */
import type { ChallengeLevel } from "../types";

const ORDER: ChallengeLevel[] = ["beginner", "intermediate", "advanced"];

/** The next level up, or null when the learner is already at the top. */
export function nextLevel(level: ChallengeLevel): ChallengeLevel | null {
  const index = ORDER.indexOf(level);
  return index === -1 || index === ORDER.length - 1 ? null : ORDER[index + 1];
}
