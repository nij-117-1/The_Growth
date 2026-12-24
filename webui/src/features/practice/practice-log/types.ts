// src/features/practice/practice-log/types.ts
/** Client-safe types and limits for the Practice Log. No server imports. */

export const PRACTICE_TYPES = ["drill", "free", "study", "review"] as const;
export type PracticeType = (typeof PRACTICE_TYPES)[number];

export const PRACTICE_TYPE_LABEL: Record<PracticeType, string> = {
  drill: "Drill",
  free: "Sparring / free work",
  study: "Study",
  review: "Review",
};

export const LIMITS = {
  subject: 80,
  focus: 200,
  notes: 1000,
  minutesMax: 600,
  maxSessionsPerSubject: 3000,
} as const;

/** What the AI debrief returns for one session. AI-generated. */
export interface PracticeDebrief {
  reflection: string;
  keep: string;
  adjust: string;
  generatedAt: string;
}

export interface PracticeSession {
  id: string;
  /** Master subject this session belongs to. */
  masterSubjectId?: string;
  /** Local calendar day the learner practised, "YYYY-MM-DD". */
  date: string;
  /** Skill or sub-skill, for example "Thai boxing" or "Thai boxing: clinch". */
  subject: string;
  minutes: number;
  focus: string;
  type: PracticeType;
  /** Rate of perceived exertion, 1 to 10. */
  effort: number;
  /** How the session felt, 1 (poor) to 5 (great). */
  feel: number;
  notes: string;
  /** The one thing to work on next time. Absent on older records. */
  next?: string;
  createdAt: string;
  updatedAt: string;
  debrief?: PracticeDebrief;
}

/** What the form sends. The owner, id, and timestamps are set on the server. */
export interface PracticeSessionInput {
  /** Omit to create. */
  id?: string;
  date: string;
  subject: string;
  minutes: number;
  focus: string;
  type: PracticeType;
  effort: number;
  feel: number;
  notes: string;
  next?: string;
}

export interface WeekStat {
  /** Monday of the week, "YYYY-MM-DD". */
  weekStart: string;
  minutes: number;
  sessions: number;
  /** Average effort (RPE) of the week's sessions, or null when there were none. */
  avgEffort: number | null;
}

export interface PracticeInsights {
  /** Last 8 weeks, oldest first. The last item is the current week. */
  weeks: WeekStat[];
  currentStreakDays: number;
  longestStreakDays: number;
  /** Weekly target in minutes from the profile (hoursPerWeek * 60), or null when not set. */
  weeklyTargetMinutes: number | null;
  /** Minutes this week divided by the target, or null with no target. Can be above 1. */
  targetRatio: number | null;
  /** A gentle note when load jumped sharply, or null. */
  overloadNote: string | null;
  totalSessions: number;
}

export interface PracticeSubjectInfo {
  id: string;
  name: string;
  kind: string;
  hoursPerWeek: number | null;
}

/** Everything the page needs. `subject` is null when no master subject is active. */
export interface PracticeLogData {
  subject: PracticeSubjectInfo | null;
  /** Newest first. */
  sessions: PracticeSession[];
  insights: PracticeInsights;
  /** The day the server (or the client, when it sent one) considers today. */
  today: string;
}

export type PracticeActionResult =
  | { ok: true; data: PracticeLogData; savedId?: string }
  | { ok: false; error: string };
