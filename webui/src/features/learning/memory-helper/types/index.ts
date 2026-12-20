// src/features/learning/memory-helper/types/index.ts
/**
 * Zod schemas + TypeScript types for the Memory Helper API
 * (Backend/learning/memory_helper/api.md).
 */
import { z } from "zod";
import { legacyPlanToSteps } from "../lib/plan";

export const memoryTechniques = [
  "Best Fit",
  "Method of Loci",
  "Peg Words",
  "Acronyms",
  "Chunking",
  "Storytelling",
  "Keyword Method",
] as const;

export const MemoryTechniqueSchema = z.enum(memoryTechniques);

export const MemoryRequestFormSchema = z.object({
  topic: z.string().trim().min(5, "Topic must be at least 5 characters").max(2000),
  technique: MemoryTechniqueSchema.default("Best Fit"),
});
export type MemoryRequestFormValues = z.infer<typeof MemoryRequestFormSchema>;

export const MemoryRequestSchema = z.object({
  topic: z.string().trim().min(5),
  technique: z.string().trim().optional(),
});
export type MemoryRequest = z.infer<typeof MemoryRequestSchema>;

export const MemoryHookSchema = z.object({
  concept: z.string(),
  hook: z.string(),
});
export type MemoryHook = z.infer<typeof MemoryHookSchema>;

export const RetentionStepSchema = z.object({
  when: z.string(),
  task: z.string(),
});
export type RetentionStep = z.infer<typeof RetentionStepSchema>;

export const MemoryResponseSchema = z.object({
  technique_used: z.string().optional(),
  explanation: z.string(),
  memory_hooks: z.array(MemoryHookSchema).default([]),
  // Saved sets from before the list format hold one text block. Convert it on read.
  retention_plan: z.preprocess(
    (value) => (typeof value === "string" ? legacyPlanToSteps(value) : value),
    z.array(RetentionStepSchema).default([]),
  ),
  // Indexes of review steps marked done. Optional, so results saved before progress tracking still load.
  completed_steps: z.array(z.number().int().nonnegative()).optional(),
});
export type MemoryResponse = z.infer<typeof MemoryResponseSchema>;
