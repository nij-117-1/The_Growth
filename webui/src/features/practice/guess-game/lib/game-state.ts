// src/features/practice/guess-game/lib/game-state.ts
/** Pure helpers for the state of a Guess Game session. */
import type { GuessGameSession } from "../types";

/** A game is over once it is solved, revealed, or out of guesses. */
export function isGameOver(game: GuessGameSession): boolean {
  return game.solved || Boolean(game.revealed) || game.guesses.length >= game.maxGuesses;
}
