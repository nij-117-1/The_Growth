// src/features/learning/memory-revision/types/index.ts
/**
 * A saved Memory Helper result (hooks, explanation, retention plan) plus its
 * revision schedule. Stored per owner in DATA_DIR/memory-sets.json.
 */
import { z } from "zod";
import { MemoryResponseSchema } from "@/features/learning/memory-helper/types";

/** Indexes of review steps marked done (same shape as the generator result's completed_steps). */
const CompletedStepsSchema = z.array(z.number().int().nonnegative().max(199)).max(200);

export const SaveMemorySetInputSchema = z.object({
  topic: z.string().trim().min(5, "Topic must be at least 5 characters").max(2000),
  technique: z.string().trim().default(""),
  result: MemoryResponseSchema,
  /** Progress at the time of saving. Optional, so callers that do not send it still work. */
  completed_steps: CompletedStepsSchema.optional(),
});
export type SaveMemorySetInput = z.infer<typeof SaveMemorySetInputSchema>;

const HookTextSchema = z.object({
  concept: z.string().trim().min(1, "Each hook needs a concept").max(200),
  hook: z.string().trim().min(1, "Each hook needs text").max(2000),
});

/** Edits to a saved set's title and memory hooks. Review fields are never editable here. */
export const UpdateMemorySetInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120),
  memory_hooks: z.array(HookTextSchema).min(1, "Keep at least one hook").max(50),
});
export type UpdateMemorySetInput = z.infer<typeof UpdateMemorySetInputSchema>;

/** The full list of review steps marked done for one saved set. */
export const SetProgressInputSchema = z.object({ completed_steps: CompletedStepsSchema });
export type SetProgressInput = z.infer<typeof SetProgressInputSchema>;

export const GradeSchema = z.enum(["again", "hard", "good", "easy"]);

/** Scheduler fields. Absent on sets saved before the scheduler existed; created on the first graded review. */
export const SchedulerStateSchema = z.object({
  intervalDays: z.number().positive(),
  ease: z.number(),
  repetitions: z.number().int().min(0),
  lapses: z.number().int().min(0),
});

/** One graded review. Absent on older sets. Capped to the most recent entries. */
export const SetReviewLogEntrySchema = z.object({
  at: z.string(),
  grade: GradeSchema,
  early: z.boolean(),
});
export type SetReviewLogEntry = z.infer<typeof SetReviewLogEntrySchema>;

export const MemorySetSchema = z.object({
  id: z.string(),
  owner: z.string(),
  masterSubjectId: z.string().nullable().optional(),
  /** Short title for lists, taken from the topic. */
  title: z.string(),
  topic: z.string(),
  technique: z.string(),
  technique_used: z.string().optional(),
  explanation: z.string(),
  memory_hooks: z.array(z.object({ concept: z.string(), hook: z.string() })),
  // Same field as the generator result, including the conversion for older saved sets.
  retention_plan: MemoryResponseSchema.shape.retention_plan,
  /** Leitner box, 0 to 5. Sets the gap before the next review. */
  box: z.number().int().min(0),
  dueAt: z.string(),
  timesReviewed: z.number().int().min(0),
  timesRemembered: z.number().int().min(0),
  lastReviewedAt: z.string().nullable(),
  /** True when the latest review was taken before the set was due. Absent on older records (treated as on time). */
  lastReviewEarly: z.boolean().optional(),
  /** Spaced-repetition state. Optional: older sets get it lazily (see lib/review-set.ts). dueAt stays the schedule's source of truth. */
  sched: SchedulerStateSchema.optional(),
  /** Recent graded reviews, newest last. Optional for older sets. */
  reviewLog: z.array(SetReviewLogEntrySchema).optional(),
  /** Indexes of retention steps marked done. Absent on older sets (treated as none done). */
  completed_steps: CompletedStepsSchema.optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type MemorySet = z.infer<typeof MemorySetSchema>;
