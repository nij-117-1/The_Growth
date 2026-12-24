// src/features/linguistic/rewriter/types/index.ts
/**
 * Zod schemas + TypeScript types for the Rewriter.
 */
import { z } from "zod";

/** "paraphrase" is shown as "Improve". The stored value is kept so old drafts still load. */
export const transformationGoals = ["paraphrase", "proofread", "shorten", "simplify", "expand"] as const;
export const TransformationGoalSchema = z.enum(transformationGoals);
export type TransformationGoal = z.infer<typeof TransformationGoalSchema>;

export const ORIGINAL_TEXT_MAX = 10000;
export const CUSTOM_INSTRUCTIONS_MAX = 1000;

export const RewriteFormSchema = z.object({
  original_text: z
    .string()
    .trim()
    .min(1, "Paste or type the text to rewrite.")
    .max(ORIGINAL_TEXT_MAX, `Shorten the text to ${ORIGINAL_TEXT_MAX} characters or fewer.`),
  target_tone: z.string().trim().min(1, "Choose a tone, or type your own.").max(200, "Use 200 characters or fewer."),
  audience: z.string().trim().min(1, "Choose who it is for, or type your own.").max(200, "Use 200 characters or fewer."),
  transformation_goal: TransformationGoalSchema.default("paraphrase"),
  custom_instructions: z
    .string()
    .trim()
    .max(CUSTOM_INSTRUCTIONS_MAX, `Use ${CUSTOM_INSTRUCTIONS_MAX} characters or fewer.`)
    .default(""),
});
export type RewriteFormValues = z.infer<typeof RewriteFormSchema>;

export const RewriteResponseSchema = z.object({
  rationale: z.string().default(""),
  rewritten_text: z.string(),
  improvements_made: z.array(z.string()).default([]),
});
export type RewriteResponse = z.infer<typeof RewriteResponseSchema>;

/**
 * A stored result. `source_text` and `request` record what the rewrite was made from, for the
 * comparison and the "settings changed" notice. Optional because older saved drafts lack them.
 */
export const RewriteOutcomeSchema = RewriteResponseSchema.extend({
  source_text: z.string().optional(),
  request: RewriteFormSchema.optional().catch(undefined),
});
export type RewriteOutcome = z.infer<typeof RewriteOutcomeSchema>;

export type RewriteActionResult = { ok: true; data: RewriteResponse } | { ok: false; error: string };
