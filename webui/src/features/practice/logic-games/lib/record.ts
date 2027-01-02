/**
 * What one finished Logic Games round writes to the activity log (docs/GAME_RULES.md).
 * Pure and client-safe: no I/O, no clock reads. The server (record.server.ts) supplies the day and the check.
 *
 * Rules used here:
 * - Each round is one task: one entry, scored, in the Mind area, with proof "measured".
 * - A solved round has correct 1 of 1. A round that was given up has correct 0, so it earns the 20 for the work.
 * - Hints are help: they halve the bonus once and remove it from two on (bonusFor in xp.ts).
 * - The difficulty is the one the round was made at, as 1 to 4. A missing level counts as Normal.
 * - The three games share one daily cap (capGroup), so they give full XP for 3 rounds a day together.
 * - A riddle or puzzle about a subskill is a theme. It gets the skill but is not proof of the subskill.
 */
import { bonusFor, WORK_XP } from "../../../activity-log/lib/xp";
import type { ActivityEntry, Difficulty } from "../../../activity-log/types";
import type { LogicWhere } from "./place";

export const LOGIC_GAMES = ["puzzle", "riddle", "guess-game"] as const;
export type LogicGame = (typeof LOGIC_GAMES)[number];

export const LOGIC_CAP_GROUP = "logic-games";

const LABELS: Record<LogicGame, string> = {
  puzzle: "Puzzle",
  riddle: "Riddle",
  "guess-game": "Guess game",
};

/** The tier names each game uses, mapped to 1 (Easy) to 4 (Expert). Riddles and puzzles share one table. */
const POINTS: Record<LogicGame, Readonly<Record<string, Difficulty>>> = {
  puzzle: { novice: 1, intermediate: 2, expert: 3, genius: 4 },
  riddle: { novice: 1, intermediate: 2, expert: 3, genius: 4 },
  "guess-game": { easy: 1, medium: 2, hard: 3, expert: 4 },
};

/** The difficulty point for a tier name, or undefined when the game does not use that name. */
export function difficultyPoint(game: LogicGame, tier: string | undefined | null): Difficulty | undefined {
  return tier ? POINTS[game][tier] : undefined;
}

export interface LogicRoundFacts {
  game: LogicGame;
  /** Unique per round. The same round is counted once. */
  roundId: string;
  solved: boolean;
  /** Hints used before the end of the round. */
  hints: number;
  /** 1 to 4. Fixed when the round started. */
  difficulty: Difficulty;
  where: LogicWhere | null;
  /** YYYY-MM-DD in the person's day, and the ISO time. Passed in, so this module reads no clock. */
  day: string;
  at: string;
}

/** The activity entry for a finished round. Its key is the game and round id, so it cannot count twice. */
export function roundEntry(facts: LogicRoundFacts): ActivityEntry {
  const entry: ActivityEntry = {
    key: `${facts.game}:${facts.roundId}`,
    day: facts.day,
    at: facts.at,
    source: "practice",
    area: "mind",
    proof: "measured",
    label: LABELS[facts.game],
    correct: facts.solved ? 1 : 0,
    total: 1,
    difficulty: facts.difficulty,
    help: facts.hints,
    masterSubjectId: facts.where?.skillId ?? null,
    capGroup: LOGIC_CAP_GROUP,
  };
  if (facts.where?.subskillId) entry.subskillId = facts.where.subskillId;
  return entry;
}

/** The XP this round earns before the daily cap. The cap can make it 0 when the day is full. */
export function roundXpBeforeCap(entry: ActivityEntry): number {
  return WORK_XP + bonusFor(entry);
}
