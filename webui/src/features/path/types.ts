// src/features/path/types.ts
/** Shared data for My Path. Client-safe. Every record belongs to one path (`pathId`). */
import { z } from "zod";

export const PACK_IDS = ["medicine", "sport", "general"] as const;
export type PackId = (typeof PACK_IDS)[number];

export interface PackInfo {
  id: PackId;
  name: string;
  example: string;
  /** Always shown near advice for this kind of field. */
  safety: string;
}

export const PACKS: Record<PackId, PackInfo> = {
  medicine: {
    id: "medicine",
    name: "Medicine and health care",
    example: "Become a heart surgeon",
    safety: "For study and practice only. It is not medical advice and must never be used to decide about a real patient.",
  },
  sport: {
    id: "sport",
    name: "Sport and fitness",
    example: "Run 800 m at national level",
    safety: "This does not replace a coach or a doctor. Stop if something hurts, and get injuries checked.",
  },
  general: {
    id: "general",
    name: "Any other field",
    example: "Become a great teacher, chef or engineer",
    safety: "AI can be wrong. Check important facts with someone who works in the field.",
  },
};

export const LIMITS = {
  goal: 200,
  field: 80,
  country: 60,
  title: 120,
  text: 1000,
  stages: 12,
  checkpoints: 12,
  paths: 10,
} as const;

export const CheckpointSchema = z.object({
  id: z.string().min(1).max(64),
  text: z.string().trim().min(1).max(300),
  done: z.boolean(),
});
export type Checkpoint = z.infer<typeof CheckpointSchema>;

export const SourceLinkSchema = z.object({
  title: z.string().max(200),
  url: z.string().max(500).regex(/^https?:\/\//),
});
export type SourceLink = z.infer<typeof SourceLinkSchema>;

export const StageSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().trim().min(1).max(LIMITS.title),
  summary: z.string().max(LIMITS.text),
  checkpoints: z.array(CheckpointSchema).max(LIMITS.checkpoints),
});
export type Stage = z.infer<typeof StageSchema>;

export const PathSchema = z.object({
  id: z.string().min(1).max(64),
  goal: z.string().trim().min(1).max(LIMITS.goal),
  field: z.string().trim().min(1).max(LIMITS.field),
  pack: z.enum(PACK_IDS),
  country: z.string().max(LIMITS.country).default(""),
  hoursPerWeek: z.number().min(0).max(100).nullable().default(null),
  stages: z.array(StageSchema).max(LIMITS.stages),
  /** The stage the person is working on now. */
  stageId: z.string().max(64),
  /** True while the stages are an AI draft the person has not confirmed. */
  aiDrafted: z.boolean().default(false),
  sources: z.array(SourceLinkSchema).max(12).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type CareerPath = z.infer<typeof PathSchema>;

export interface PathDoc {
  activeId: string | null;
  paths: CareerPath[];
}

export interface Metric {
  id: string;
  pathId: string;
  name: string;
  unit: string;
  better: "higher" | "lower";
  target: number | null;
}

export interface Score {
  id: string;
  pathId: string;
  metricId: string;
  value: number;
  /** YYYY-MM-DD */
  date: string;
  note: string;
}

export interface ScoreDoc {
  metrics: Metric[];
  scores: Score[];
}

/** One day of body and recovery. Scales are 1 (low) to 5 (high), effort is 1 to 10. */
export interface DayLog {
  /** YYYY-MM-DD */
  date: string;
  sleepHours: number | null;
  soreness: number | null;
  energy: number | null;
  stress: number | null;
  sessionMinutes: number | null;
  effort: number | null;
  pain: boolean;
  note: string;
}

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };
