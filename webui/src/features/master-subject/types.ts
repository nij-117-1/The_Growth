// src/features/master-subject/types.ts
/**
 * Client-safe types for the master subject: the broad field a learner is working in
 * (for example "Machine Learning" or "Spanish"). It is chosen on the Learning page and can be
 * switched from the navbar. Saved learning data is tagged with it, and every AI call receives it
 * as hidden background context (it is never shown in forms).
 */

/** What kind of subject this is. It changes the guidance the AI gets. Missing means "knowledge". */
export const MASTER_SUBJECT_KINDS = ["knowledge", "physical", "creative", "mixed"] as const;
export type MasterSubjectKind = (typeof MASTER_SUBJECT_KINDS)[number];

export const MASTER_SUBJECT_LEVELS = ["beginner", "some", "intermediate", "advanced"] as const;
export type MasterSubjectLevel = (typeof MASTER_SUBJECT_LEVELS)[number];

/** The learner's own description of themselves. Every field is optional and may be left out. */
export interface MasterSubjectProfile {
  goal?: string;
  level?: MasterSubjectLevel;
  /** Hours the learner can spend per week, 0 to MASTER_SUBJECT_HOURS_MAX. */
  hoursPerWeek?: number;
  equipment?: string;
  /** Injuries, time limits, or anything else the plan must respect. Sensitive. */
  constraints?: string;
}

export interface MasterSubjectView {
  id: string;
  name: string;
  /** Optional note for the AI ("Anything else"). */
  description: string;
  kind: MasterSubjectKind;
  profile: MasterSubjectProfile;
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
  /** Omit to keep the current kind when editing, or "knowledge" when creating. */
  kind?: MasterSubjectKind;
  /** Omit to keep the current profile when editing. Send {} to clear it. */
  profile?: MasterSubjectProfile;
}

/** The active subject as AI calls see it. */
export interface ActiveMasterSubject {
  id: string;
  name: string;
  description: string;
  kind: MasterSubjectKind;
  profile: MasterSubjectProfile;
}

export const MASTER_SUBJECT_NAME_MAX = 80;
export const MASTER_SUBJECT_DESCRIPTION_MAX = 500;
export const MASTER_SUBJECT_GOAL_MAX = 300;
export const MASTER_SUBJECT_EQUIPMENT_MAX = 200;
export const MASTER_SUBJECT_CONSTRAINTS_MAX = 300;
export const MASTER_SUBJECT_HOURS_MAX = 80;
export const MAX_MASTER_SUBJECTS = 50;

/** Window event fired after the active subject or the list changes, so every open view reloads. */
export const MASTER_SUBJECT_CHANGED_EVENT = "master-subject-changed";

export function notifyMasterSubjectChanged(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(MASTER_SUBJECT_CHANGED_EVENT));
}
