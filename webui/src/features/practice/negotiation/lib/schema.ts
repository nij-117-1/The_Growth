// src/features/practice/negotiation/lib/schema.ts
/**
 * Output schemas for the negotiation model calls. The model fills each one through a forced tool call.
 * Field order is the order the model writes the fields: reasoning first, then numbers and verdicts.
 */
import { z } from "zod";
import type { OrderRule } from "@/features/ai/lib/structured";
import { InternalPositionSchema, NegotiationScenarioSchema } from "../types";

const score010 = z.number().int().min(0).max(10);

export const scenarioOutput = z.object({
  scenario: NegotiationScenarioSchema,
});

export const opponentOutput = z.object({
  response: z.string(),
  internal_position: InternalPositionSchema,
});

export const analysisOutput = z.object({
  tactics_used: z.array(z.string()).max(12),
  feedback_snippet: z.string().min(1).max(500),
  effectiveness_rating: z.number().int().min(1).max(10),
});

export const analysisOrder: OrderRule = {
  reasoning: ["tactics_used", "feedback_snippet"],
  numeric: ["effectiveness_rating"],
};

export const evaluationOutput = z.object({
  strengths: z.array(z.string()).max(8),
  areas_for_improvement: z.array(z.string()).max(8),
  key_takeaways: z.array(z.string()).max(8),
  suggested_resources: z.array(z.string()).max(8),
  scores_by_category: z.object({
    preparation: score010,
    communication: score010,
    strategy: score010,
    listening: score010,
    problem_solving: score010,
    flexibility: score010,
  }),
  overall_score: z.number().int().min(0).max(100),
});

export const evaluationOrder: OrderRule = {
  reasoning: ["strengths", "areas_for_improvement", "key_takeaways", "suggested_resources"],
  numeric: ["scores_by_category", "overall_score"],
};
