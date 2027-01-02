/**
 * Which skill and subskill a Logic Games session is for (Puzzles, Riddles, Guess Game).
 * Pure and client-safe. The server checks the place again before it is used (place.server.ts).
 *
 * Rules, from docs/v3.2 (design_standard.md and app.md):
 * - A subskill session uses the subskill's name as the topic. The skill name never goes to the model.
 * - A skill-only session keeps the topic the person typed.
 * - A General session (no place) sends no skill at all.
 * - The subskill's level sets the difficulty, so a stage is practised at its own level.
 */
// Relative imports: the node:test runner here does not resolve the "@/" alias for runtime imports.
import { placeLevel, placeSubskillName, type PlaceOption, type SessionPlace } from "../../../sessions/lib/session-place";
import type { SubskillLevel } from "../../../user-data/lib/skill-index";

/** The place as the server receives it. Null means General. */
export interface LogicWhere {
  skillId: string;
  subskillId: string | null;
}

/** The place in the form the server takes: null when the session is General. */
export function logicWhere(place: SessionPlace | null | undefined): LogicWhere | null {
  return place ? { skillId: place.skillId, subskillId: place.subskillId } : null;
}

/** The subskill's name, when the session is for one. Empty otherwise. */
export function lockedTopic(place: SessionPlace | null | undefined, options: readonly PlaceOption[]): string {
  return placeSubskillName(place, options);
}

/** Riddles and puzzles use these four tiers. */
export type ThinkDifficulty = "novice" | "intermediate" | "expert" | "genius";
export const THINK_DIFFICULTY_FOR_LEVEL: Record<SubskillLevel, ThinkDifficulty> = {
  easy: "novice",
  normal: "intermediate",
  hard: "expert",
  expert: "genius",
};

/** Guess Game uses its own four tiers. */
export type GameDifficulty = "easy" | "medium" | "hard" | "expert";
export const GAME_DIFFICULTY_FOR_LEVEL: Record<SubskillLevel, GameDifficulty> = {
  easy: "easy",
  normal: "medium",
  hard: "hard",
  expert: "expert",
};

/** The subskill's level, mapped to a tier. Undefined when the session has no subskill level. */
export function difficultyFor<T>(
  place: SessionPlace | null | undefined,
  options: readonly PlaceOption[],
  table: Record<SubskillLevel, T>,
): T | undefined {
  const level = placeLevel(place, options);
  return level ? table[level] : undefined;
}

/** True when the text is exactly the name of one of the person's skills (a skill is never the topic). */
export function namesASkill(text: string, options: readonly PlaceOption[]): boolean {
  const wanted = text.trim().toLowerCase();
  return wanted !== "" && options.some((skill) => skill.name.trim().toLowerCase() === wanted);
}

export const SKILL_AS_TOPIC_MESSAGE =
  "That topic is the name of one of your skills. Name the part you want to practise, such as a subtopic.";
