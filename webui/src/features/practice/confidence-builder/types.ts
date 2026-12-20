// src/features/practice/confidence-builder/types.ts
// Ported from android/src/features/confidence-builder/types.ts.

/** A preset area (speak-up, ask, share, decide, everyday) or the custom text the user typed. */
export type ConfidenceFocus = string;
export type ComfortLevel = "low" | "medium" | "high";
/** Confidence on a 1 (not confident) to 5 (very confident) scale. */
export type Rating = 1 | 2 | 3 | 4 | 5;

export interface ConfidenceFormValues {
  focus: ConfidenceFocus;
  situation: string;
  comfort: ComfortLevel;
  instructions: string;
}

export interface ConfidenceTask {
  title: string;
  why: string;
  steps: string[];
  successSign: string;
}

export interface ConfidenceTaskResult {
  tasks: ConfidenceTask[];
  coachNote: string;
}

/** A task the user has started. It is kept until they finish it or drop it. */
export interface ActiveRound {
  task: ConfidenceTask;
  focus: ConfidenceFocus;
  before: Rating | null;
  /** Day the user plans to try the task, as YYYY-MM-DD in their local time. Null when not set. */
  plannedFor: string | null;
  startedAt: string;
  doneAt: string | null;
  after: Rating | null;
  reflection: string;
}

/** A finished task, kept in the history with its before and after ratings. */
export interface ConfidenceEntry {
  id: string;
  title: string;
  focus: ConfidenceFocus;
  before: Rating;
  after: Rating;
  reflection: string;
  completedAt: string;
}

export interface ConfidenceLog {
  entries: ConfidenceEntry[];
  active: ActiveRound | null;
}

/** One saved set of tasks. Each set keeps the form it was made from, so Create more tasks reuses it. */
export interface ConfidenceSet {
  id: string;
  form: ConfidenceFormValues;
  result: ConfidenceTaskResult;
  createdAt: string;
  updatedAt: string;
}

/** Average confidence change for one focus area, from the finished tasks in it. */
export interface FocusTrend {
  focus: ConfidenceFocus;
  count: number;
  averageGain: number;
}

export interface ConfidenceSummary {
  count: number;
  averageGain: number | null;
  daysPracticed: number;
}

/** Result shape returned by every server action in this feature. */
export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };
