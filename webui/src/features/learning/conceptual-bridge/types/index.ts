// src/features/learning/conceptual-bridge/types/index.ts
/**
 * Zod schemas + TypeScript types for the Conceptual Bridge Builder API
 * (Backend/practice/conceptual_bridge/api.md).
 */
import { z } from "zod";

export const abstractionDepths = ["surface", "structural", "systemic"] as const;
export const AbstractionDepthSchema = z.enum(abstractionDepths);
export type AbstractionDepth = z.infer<typeof AbstractionDepthSchema>;

export const BridgeFormSchema = z.object({
  concept_a: z.string().trim().min(1, "First concept is required").max(200),
  concept_b: z.string().trim().min(1, "Second concept is required").max(200),
  abstraction_depth: AbstractionDepthSchema.default("structural"),
});
export type BridgeFormValues = z.infer<typeof BridgeFormSchema>;

export const BridgeRequestSchema = z.object({
  concept_a: z.string().min(1),
  concept_b: z.string().min(1),
  abstraction_depth: AbstractionDepthSchema.default("structural"),
});
export type BridgeRequest = z.infer<typeof BridgeRequestSchema>;

/**
 * The inputs a result was built from. Stored with each result so the page can tell when the form
 * has changed since. Optional on the result itself: results saved before this field existed load
 * fine and simply never show the "inputs changed" notice.
 */
export const BridgeInputsSchema = z.object({
  concept_a: z.string(),
  concept_b: z.string(),
  abstraction_depth: AbstractionDepthSchema,
});
export type BridgeInputs = z.infer<typeof BridgeInputsSchema>;

export const BridgeResponseSchema = z.object({
  structural_analogy: z.string(),
  bridging_narrative: z.string(),
  insight_question: z.string(),
  cognitive_flexibility_score: z.number().int().min(1).max(5),
  status: z.string().default("success"),
  /** Inputs the result was generated from (additive, optional for older saved results). */
  concept_a: z.string().optional(),
  concept_b: z.string().optional(),
  abstraction_depth: AbstractionDepthSchema.optional(),
  /** Where the analogy stops holding (additive). */
  where_it_breaks: z.string().optional(),
  /** The learner's own answer to the insight question. Sent to the model only on "Check my answer". */
  learner_answer: z.string().max(4000).optional(),
  learner_feedback: z
    .object({ what_works: z.string(), what_is_missing: z.string(), next_question: z.string() })
    .optional(),
  /** Client-side id and generation time, used by the saved history (additive, optional). */
  id: z.string().optional(),
  generated_at: z.string().optional(),
});
export type BridgeResponse = z.infer<typeof BridgeResponseSchema>;

/** A result that is kept in the history list: it always has an id, a time and its inputs. */
export const SavedBridgeSchema = BridgeResponseSchema.extend({
  id: z.string(),
  generated_at: z.string(),
  ...BridgeInputsSchema.shape,
});
export type SavedBridge = z.infer<typeof SavedBridgeSchema>;
