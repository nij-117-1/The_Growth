// src/features/learning/memory-revision/types/index.ts
/**
 * A saved Memory Helper result (hooks, explanation, retention plan) plus its
 * revision schedule. Stored per owner in DATA_DIR/memory-sets.json.
 */
import { z } from "zod";
import { MemoryResponseSchema } from "@/features/learning/memory-helper/types";

export const SaveMemorySetInputSchema = z.object({
  topic: z.string().trim().min(5, "Topic must be at least 5 characters").max(2000),
  technique: z.string().trim().default(""),
  result: MemoryResponseSchema,
});
export type SaveMemorySetInput = z.infer<typeof SaveMemorySetInputSchema>;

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
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type MemorySet = z.infer<typeof MemorySetSchema>;
