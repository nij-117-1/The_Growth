/** Client-safe types and limits for Task of the Day. No server imports. */
import type { MasterSubjectKind, MasterSubjectLevel } from "@/features/master-subject/types";

export const TASK_MINUTES = [5, 10, 20, 30] as const;
export const PAIN_LEVELS = ["none", "mild", "sharp"] as const;
export type PainLevel = (typeof PAIN_LEVELS)[number];
export const FEELS = ["easy", "right", "hard"] as const;
export type Feel = (typeof FEELS)[number];
export const OPTION_KINDS = ["review", "next", "light"] as const;
export type OptionKind = (typeof OPTION_KINDS)[number];
export type Direction = "harder" | "easier";

export const HISTORY_SIZE = 5;
export const LIMITS = { focus: 100, have: 200, custom: 500, painWhere: 100, note: 300 } as const;

/** What the form sends. Everything except pain is remembered per subject. */
export interface TaskForm {
  level: MasterSubjectLevel;
  minutes: number;
  focus: string;
  have: string;
  custom: string;
}

export interface Pain {
  level: PainLevel;
  where: string;
}

export interface TaskOption {
  id: string;
  kind: OptionKind;
  title: string;
  why: string;
  steps: string[];
  selfCheck: string;
  minutes: number;
}

export interface Offer {
  /** "YYYY-MM-DD" */
  date: string;
  pain: PainLevel;
  /** "basic": fixed rules because the AI was unavailable. "fixed": dry-land only, for water and first aid. */
  source: "ai" | "basic" | "fixed";
  options: TaskOption[];
}

export interface DailyTask extends TaskOption {
  date: string;
  pain: PainLevel;
  status: "open" | "done" | "skipped";
  feel?: Feel;
  note?: string;
}

export interface TaskData {
  /** Null when no master subject is active. */
  subject: { id: string; name: string; kind: MasterSubjectKind } | null;
  today: string;
  form: TaskForm;
  offer: Offer | null;
  /** Newest first, at most HISTORY_SIZE. */
  history: DailyTask[];
}

export type TaskResult = { ok: true; data: TaskData } | { ok: false; error: string };
