// src/features/master-subject/types.ts
/**
 * Client-safe types for the master subject: the broad field a learner is working in
 * (for example "Machine Learning" or "Spanish"). It is chosen on the Learning page and can be
 * switched from the navbar. Saved learning data is tagged with it, and every AI call receives it
 * as hidden background context (it is never shown in forms).
 */

export interface MasterSubjectView {
  id: string;
  name: string;
  /** Optional note for the AI, such as the learner's level or goal. */
  description: string;
  updatedAt: string;
}

export interface MasterSubjectsState {
  subjects: MasterSubjectView[];
  /** The subject in use. Null when none has been chosen yet. */
  activeId: string | null;
}

export interface MasterSubjectInput {
  /** Omit to create a subject. */
  id?: string;
  name: string;
  description: string;
}

export const MASTER_SUBJECT_NAME_MAX = 80;
export const MASTER_SUBJECT_DESCRIPTION_MAX = 500;
export const MAX_MASTER_SUBJECTS = 50;

/** Window event fired after the active subject or the list changes, so every open view reloads. */
export const MASTER_SUBJECT_CHANGED_EVENT = "master-subject-changed";

export function notifyMasterSubjectChanged(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(MASTER_SUBJECT_CHANGED_EVENT));
}
