/**
 * How a skill is doing, from its own activity log. Pure and client-safe.
 *
 * This is the working standard for skill status (see docs/SKILL_WORKING_STANDARD.md). The Overview
 * shows these states, so change the thresholds here and in that document together.
 */
import { summarize } from "../../activity-log/lib/entries";
import type { ActivityEntry } from "../../activity-log/types";

/** Active: work in the last 7 days. Resting: 8 to 21 days. Idle: longer. New: no work yet. */
export const ACTIVE_WITHIN_DAYS = 7;
export const RESTING_WITHIN_DAYS = 21;

export type SkillState = "new" | "active" | "resting" | "idle";

export const STATE_LABEL: Record<SkillState, string> = {
  new: "Not started",
  active: "Active",
  resting: "Resting",
  idle: "Idle",
};

export interface SkillStatus {
  state: SkillState;
  /** The day of the latest entry (YYYY-MM-DD), or null when there is none. */
  lastDay: string | null;
  /** Entries in the last 7 and 30 days, counting today. */
  week: number;
  month: number;
}

const DAY_MS = 86_400_000;

/** Whole days from `day` to `today`. Negative when `day` is later than today. */
export function daysBetween(day: string, today: string): number {
  return Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`)) / DAY_MS);
}

export function skillStatus(entries: readonly ActivityEntry[], today: string): SkillStatus {
  if (entries.length === 0) return { state: "new", lastDay: null, week: 0, month: 0 };
  const lastDay = entries.reduce((latest, entry) => (entry.day > latest ? entry.day : latest), entries[0].day);
  const gap = daysBetween(lastDay, today);
  const state: SkillState = gap <= ACTIVE_WITHIN_DAYS ? "active" : gap <= RESTING_WITHIN_DAYS ? "resting" : "idle";
  const { week, month } = summarize(entries, today);
  return { state, lastDay, week, month };
}
