// src/features/practice/guess-game/lib/progress.ts
/** Pure helpers for the progress strip and the starter questions of a Guess Game. */
import type { GuessGameSession } from "../types";

/** Questions anyone can ask about most answers. Asking is free, so one tap sends one. */
export const STARTER_QUESTIONS = [
  "Is it alive?",
  "Is it bigger than a bicycle?",
  "Is it made by people?",
  "Was it invented or discovered in the last 100 years?",
  "Is it something you can hold?",
] as const;

export interface GameProgress {
  used: number;
  max: number;
  left: number;
  questions: number;
  hints: number;
}

/** Counts the tries used and left, plus the questions and hints so far. */
export function gameProgress(game: GuessGameSession): GameProgress {
  const used = game.guesses.length;
  return {
    used,
    max: game.maxGuesses,
    left: Math.max(0, game.maxGuesses - used),
    questions: game.asked?.length ?? 0,
    hints: game.hints.length,
  };
}

/** One entry per try: true when it is used. Used for the visual tries strip. */
export function triesUsed(progress: GameProgress): boolean[] {
  return Array.from({ length: progress.max }, (_, index) => index < progress.used);
}

/** Starter questions the player has not asked yet, in their listed order, at most `count`. */
export function pickStarterQuestions(asked: readonly string[], count = 3): string[] {
  const seen = new Set(asked.map((question) => question.trim().toLowerCase()));
  return STARTER_QUESTIONS.filter((question) => !seen.has(question.toLowerCase())).slice(0, count);
}
