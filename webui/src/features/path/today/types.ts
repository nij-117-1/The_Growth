/** Client-safe types for "Today's Training". No server imports. */

export const MINUTE_CHOICES = [20, 40, 60] as const;
export type Minutes = (typeof MINUTE_CHOICES)[number];

export interface DoneEntry {
  /** YYYY-MM-DD */
  date: string;
  pathId: string;
  checkpointId: string;
  minutes: number;
}

export interface AiSteps {
  steps: { title: string; time: string; how: string }[];
  watchOut: string;
}

/** AI steps kept for one day, so they are still there after visiting a tool. */
export interface SavedSteps extends AiSteps {
  /** Identifies the session the steps were written for. */
  key: string;
}

export interface TodayDoc {
  done: DoneEntry[];
  detail: SavedSteps | null;
}
