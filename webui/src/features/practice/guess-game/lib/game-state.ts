// src/features/practice/guess-game/lib/game-state.ts
/** Pure helpers for the state of a Guess Game session. */
import type { GuessGameSession } from "../types";

/** A game is over once it is solved, revealed, or out of guesses. */
export function isGameOver(game: GuessGameSession): boolean {
  return game.solved || Boolean(game.revealed) || game.guesses.length >= game.maxGuesses;
}

/** Lower case, no accents, punctuation, extra spaces, or leading article. */
export function normalizeAnswer(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim()
    .replace(/^(the|a|an) /, "");
}

/** True when the guess is the answer word for word, so the judge model cannot mark it wrong. */
export function isExactMatch(guess: string, answer: string): boolean {
  const normalized = normalizeAnswer(answer);
  return normalized !== "" && normalizeAnswer(guess) === normalized;
}

/** Hides the answer if a hint or reply from the model spells it out. */
export function redactAnswer(text: string, answer: string): string {
  const core = answer.trim().replace(/^(the|a|an)\s+/i, "");
  if (core.length < 3) return text;
  const pattern = core.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
  return text.replace(new RegExp(`(?<![\\p{L}\\p{N}])${pattern}(?![\\p{L}\\p{N}])`, "giu"), "▒▒▒");
}

/** Plain words for the judge's 0 to 1 closeness score. */
export function warmthLabel(closeness: number): string {
  if (closeness >= 0.8) return "Very close";
  if (closeness >= 0.55) return "Warm";
  if (closeness >= 0.25) return "Lukewarm";
  return "Cold";
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : word.endsWith("s") ? "es" : "s"}`;

/** What it took to finish a game, e.g. "3 guesses · 4 questions · 2 hints". */
export function gameSummary(game: GuessGameSession): string {
  return [
    plural(game.guesses.length, "guess"),
    plural(game.asked?.length ?? 0, "question"),
    plural(game.hints.length, "hint"),
  ].join(" · ");
}
