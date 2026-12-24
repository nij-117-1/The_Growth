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
  /** The type and level this challenge was made for. Older drafts have none: the form's values are shown. */
  challengeType?: ChallengeType;
  skillLevel?: ChallengeLevel;
  /** What the learner wrote, and the latest check of it. */
  answer: string;
  feedback: AnswerCheck | null;
}

export interface CriterionCheck {
  criterion: string;
  met: boolean;
  comment: string;
}

export interface AnswerCheck {
  criteria: CriterionCheck[];
  passed: boolean;
  summary: string;
  nextStep: string;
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
