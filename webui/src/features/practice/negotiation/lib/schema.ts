// src/features/practice/negotiation/lib/schema.ts
/**
 * Output schemas for the negotiation model calls. The model fills each one through a forced tool call.
 * Field order is the order the model writes the fields: reasoning first, then numbers and verdicts.
 */
import { z } from "zod";
import type { OrderRule } from "@/features/ai/lib/structured";
import {
  InternalPositionSchema,
  MomentSchema,
  NegotiationDifficultySchema,
  NegotiationScenarioSchema,
  StakesSchema,
} from "../types";

const score010 = z.number().int().min(0).max(10);

export const scenarioOutput = z.object({
  scenario: NegotiationScenarioSchema.extend({ your_walk_away: z.string() }),
  difficulty_assigned: NegotiationDifficultySchema,
  stakes_assigned: StakesSchema,
  domain_used: z.string().min(1),
  opponent_style_used: z.string().min(1),
});

export const opponentOutput = z.object({
  response: z.string(),
  internal_position: InternalPositionSchema,
});

export const reviewOutput = z.object({
  tactics_used: z.array(z.string()).max(12),
  what_worked: z.array(z.string()).max(3),
  what_to_change: z.array(z.string()).max(3),
  suggested_rewrite: z.string().min(1),
  coach_message: z.string().min(1).max(600),
  effectiveness_rating: z.number().int().min(1).max(10),
});

export const reviewOrder: OrderRule = {
  reasoning: ["tactics_used", "what_worked", "what_to_change", "suggested_rewrite", "coach_message"],
  numeric: ["effectiveness_rating"],
};

export const evaluationOutput = z.object({
  moments: z.array(MomentSchema).max(3),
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
  reasoning: ["moments", "strengths", "areas_for_improvement", "key_takeaways", "suggested_resources"],
  numeric: ["scores_by_category", "overall_score"],
};
