/** Pure rules for Pause and Reframe: how a saved pause reads back to the person. Client-safe, no I/O. */
import type { Change, Inner } from "./calm";
import { INTENSITY } from "../types";

export type PauseMoment = Inner["moments"][number];

export interface PauseEntry {
  id: string;
  at: string;
  change: Change;
  before: number | null;
  after: number | null;
}

export interface PauseHistory {
  /** Pauses saved from the Pause and Reframe page (not from matched actions). */
  total: number;
  /** How many of them ended "better". */
  better: number;
  /** The newest few, newest first. */
  entries: PauseEntry[];
}

/** The word for a strength of 1 to 5, or null when it was not given. */
export function strengthWord(value: number | null): string | null {
  return value === null || value < 1 || value > INTENSITY.length ? null : INTENSITY[value - 1];
}

/** "Strong to Mild, better". Parts that were not given are left out. */
export function describePause(entry: Pick<PauseEntry, "change" | "before" | "after">): string {
  const from = strengthWord(entry.before);
  const to = strengthWord(entry.after);
  const strength = from && to ? `${from} to ${to}` : to ? `Now ${to}` : from ? `Started ${from}` : null;
  return [strength, entry.change].filter(Boolean).join(", ");
}

/** Reads the calm moments saved by this page: breathe, with no matched feeling. Newest first. */
export function pauseHistory(moments: PauseMoment[], limit = 3): PauseHistory {
  const own = moments
    .filter((moment) => moment.action === "breathe" && moment.family === null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return {
    total: own.length,
    better: own.filter((moment) => moment.change === "better").length,
    entries: own.slice(0, limit).map((moment) => ({
      id: moment.id,
      at: moment.createdAt,
      change: moment.change,
      before: moment.before,
      after: moment.after,
    })),
  };
}
