// src/features/practice/visual-feedback/types.ts
/** Client-safe types for the Visual Feedback tool. */
import type { MasterSubjectKind, MasterSubjectLevel } from "@/features/master-subject/types";

export interface CriterionResult {
  /** Rubric key, for example "proportion". */
  key: string;
  /** Label as shown, for example "Proportion". */
  label: string;
  observation: string;
  /** 1 to 5. */
  rating: number;
}

/** One saved critique. Text only, plus an optional tiny thumbnail the learner chose to keep. */
export interface VisualFeedbackEntry {
  id: string;
  masterSubjectId?: string;
  /** ISO time the critique was made. */
  createdAt: string;
  /** What the image shows, as the learner typed it. */
  skill: string;
  focus: string;
  level: MasterSubjectLevel;
  kind: MasterSubjectKind;
  rubricId: string;
  overall: string;
  criteria: CriterionResult[];
  strengths: string[];
  fixes: string[];
  drill: string;
  cannotTell: string;
  /** How the previous attempt's fixes look in this photo. Only set when there was an earlier one. */
  sinceLast?: string;
  /** Small JPEG data URL (at most THUMBNAIL_MAX_CHARS). Only present if the learner opted in. */
  thumbnail?: string;
}

export interface FeedbackInput {
  skill: string;
  focus: string;
  level: MasterSubjectLevel;
  /** Small JPEG data URL, or "" when the learner does not want one kept. */
  thumbnail: string;
  /** Rubric picked by the learner. Defaults to the master subject kind. */
  rubric?: RubricId;
}

export type RubricId = "creative" | "physical" | "generic";

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

export interface GenerateOutcome {
  entry: VisualFeedbackEntry;
  /** False when no master subject is active, so the critique was not saved. */
  saved: boolean;
  entries: VisualFeedbackEntry[];
}

export interface FeedbackPageData {
  entries: VisualFeedbackEntry[];
  subjectName: string | null;
  kind: MasterSubjectKind;
  defaultLevel: MasterSubjectLevel;
}

export const SKILL_MAX = 120;
export const FOCUS_MAX = 400;
export const THUMBNAIL_MAX_CHARS = 9000;
export const MAX_ENTRIES = 200;
