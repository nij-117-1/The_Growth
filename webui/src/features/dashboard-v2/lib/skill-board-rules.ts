/**
 * What a v2 skill page saves for one skill: the goal, its progress, and the apps put on the board.
 * Stored as skills/<id>/apps/board.json. Pure.
 */
import { isItemKey, setItems } from "@/features/skill-workspace/lib/items";

export const GOAL_MAX = 200;
export const NOTE_MAX = 200;

export interface GoalProgress {
  percent: number;
  note: string;
  /** YYYY-MM-DD */
  on: string;
}

export interface SkillBoardData {
  goal: string;
  progress: GoalProgress | null;
  items: string[];
  notesFolder?: string;
}

export const EMPTY_BOARD: SkillBoardData = { goal: "", progress: null, items: [] };

/** A usable copy of whatever is on disk. */
export function normalizeBoard(raw: unknown): SkillBoardData {
  const value = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const progress = value.progress as Partial<GoalProgress> | null | undefined;
  return {
    goal: typeof value.goal === "string" ? value.goal.slice(0, GOAL_MAX) : "",
    progress:
      progress && typeof progress.percent === "number" && Number.isFinite(progress.percent)
        ? { percent: clampPercent(progress.percent), note: String(progress.note ?? "").slice(0, NOTE_MAX), on: String(progress.on ?? "") }
        : null,
    items: Array.isArray(value.items) ? [...new Set(value.items.filter(isItemKey))] : [],
    ...(typeof value.notesFolder === "string" && value.notesFolder ? { notesFolder: value.notesFolder } : {}),
  };
}

export const clampPercent = (percent: number) => Math.min(100, Math.max(0, Math.round(percent)));

/** A new goal starts from zero. Saving the same goal again keeps its progress. */
export function withGoal(board: SkillBoardData, goal: string): SkillBoardData {
  const next = goal.trim().slice(0, GOAL_MAX);
  return { ...board, goal: next, progress: next === board.goal ? board.progress : null };
}

export const withItems = (board: SkillBoardData, keys: string[], on: boolean): SkillBoardData => ({
  ...board,
  items: setItems(board.items, keys, on),
});
