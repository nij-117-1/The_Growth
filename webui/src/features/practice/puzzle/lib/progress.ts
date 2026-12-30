/**
 * Pure helpers for the puzzle desk: how each round ended, the record per level,
 * and which level to suggest next. `rounds` is always newest first.
 */
import { difficultyLevels, type DifficultyLevel, type PuzzleRound } from "../types";
import { isSolved } from "./history";

/** "clean": solved on the first try with no hints. "open": not finished yet. */
export type Outcome = "clean" | "solved" | "revealed" | "open";

export const OUTCOME_LABEL: Record<Outcome, string> = {
  clean: "Clean solve",
  solved: "Solved",
  revealed: "Solution revealed",
  open: "Not solved yet",
};

export function outcomeOf(round: PuzzleRound): Outcome {
  if (isSolved(round)) return round.attempts.length === 1 && !round.hints?.length ? "clean" : "solved";
  return round.gaveUp || round.revealedSolution !== undefined ? "revealed" : "open";
}

export function levelRecord(rounds: readonly PuzzleRound[], level: DifficultyLevel): { solved: number; total: number } {
  const atLevel = rounds.filter((round) => round.settings.difficulty_level === level);
  return { solved: atLevel.filter(isSolved).length, total: atLevel.length };
}

/**
 * Follows the latest finished puzzle: one step up after a clean solve, one step down after
 * opening the solution, the same level otherwise. Intermediate before anything is finished.
 */
export function suggestedLevel(rounds: readonly PuzzleRound[]): DifficultyLevel {
  const last = rounds.find((round) => outcomeOf(round) !== "open");
  if (!last) return "intermediate";
  const index = difficultyLevels.indexOf(last.settings.difficulty_level);
  if (index < 0) return "intermediate";
  const step = { clean: 1, solved: 0, revealed: -1, open: 0 }[outcomeOf(last)];
  return difficultyLevels[Math.min(difficultyLevels.length - 1, Math.max(0, index + step))];
}
