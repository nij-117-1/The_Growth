/** Pure helpers for the exercise timer screen. No clock, no React. */
import { totalDurationMs } from "../../practice/practice-log/lib/timer";
import type { BodyPreset } from "./presets";

/** The move for a work round. The list repeats when it is shorter than the round count. */
export function moveForRound(preset: BodyPreset, round: number): string {
  return preset.moves[(round - 1) % preset.moves.length];
}

export type RoundState = "done" | "current" | "upcoming";

/**
 * One state per round for the progress row. During a rest, the round just finished counts as done.
 * A finished timer has every round done.
 */
export function roundStates(rounds: number, round: number, resting: boolean, finished: boolean): RoundState[] {
  return Array.from({ length: rounds }, (_, index) => {
    const number = index + 1;
    if (finished || number < round || (number === round && resting)) return "done";
    return number === round ? "current" : "upcoming";
  });
}

/** Short summary for the routine picker, for example "7 rounds · about 5 min". */
export function routineSummary(preset: BodyPreset): string {
  const minutes = Math.max(1, Math.round(totalDurationMs(preset.config) / 60_000));
  return `${preset.config.rounds} rounds · about ${minutes} min`;
}
