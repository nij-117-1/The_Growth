// src/features/learning/challenges/types.ts

export type ChallengeType = "solve" | "build" | "debug" | "explain";
export type ChallengeLevel = "beginner" | "intermediate" | "advanced";

export interface ChallengeFormValues {
  topic: string;
  challengeType: ChallengeType;
  skillLevel: ChallengeLevel;
  timeMinutes: number;
  numChallenges: number;
  instructions: string;
}

export interface Challenge {
  kept: boolean;
  title: string;
  prompt: string;
  successCriteria: string[];
  hints: string[];
  estimatedMinutes: number | null;
  /** Progress, set by the learner. Saved drafts from before this field load as not done. */
  done: boolean;
  /** Minutes the learner spent on it. Null when not recorded. */
  minutesSpent: number | null;
}

export interface ChallengeResult {
  challenges: Challenge[];
  coachNote: string;
}

export interface ChallengeDraft {
  form: ChallengeFormValues;
  result: ChallengeResult | null;
  masterSubjectId?: string;
}

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };
