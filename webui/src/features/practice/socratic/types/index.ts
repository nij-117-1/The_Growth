/**
 * Zod schemas + TypeScript types for the Socratic Challenger. A challenge turn
 * answers the learner's latest claim; a wrap-up summarises a finished discussion.
 * Ported from the Android features/socratic types.
 */
import { z } from "zod";

export const confidenceLevels = ["low", "medium", "high", "certain"] as const;
export const ConfidenceLevelSchema = z.enum(confidenceLevels);
export type ConfidenceLevel = z.infer<typeof ConfidenceLevelSchema>;

export const focusValues = ["challenge", "both-sides", "assumptions"] as const;
export const FocusSchema = z.enum(focusValues);
export type SocraticFocus = z.infer<typeof FocusSchema>;

export const HISTORY_LIMIT = 20;
export const STATEMENT_MAX = 2000;

export const SocraticRequestSchema = z.object({
  conversation_history: z.array(z.string()).max(HISTORY_LIMIT).default([]),
  user_statement: z.string().trim().min(1, "State your claim or rebuttal").max(STATEMENT_MAX),
  confidence_level: ConfidenceLevelSchema.default("medium"),
  focus: FocusSchema.default("both-sides"),
});
export type SocraticRequest = z.input<typeof SocraticRequestSchema>;

export const SocraticChallengeSchema = z.object({
  logical_fallacy_check: z.string().nullable(),
  hidden_assumption: z.string(),
  strongest_counterargument: z.string(),
  both_sides_view: z.string(),
  probing_question: z.string(),
});
export type SocraticChallenge = z.infer<typeof SocraticChallengeSchema>;

export const SocraticSynthesisSchema = z.object({
  strongest_case_for_user_view: z.string(),
  strongest_case_against_user_view: z.string(),
  shared_ground: z.string(),
  unresolved_questions: z.array(z.string()),
  refined_position: z.string(),
});
export type SocraticSynthesis = z.infer<typeof SocraticSynthesisSchema>;

export const SynthesisRequestSchema = z.object({
  conversation_history: z.array(z.string()).max(HISTORY_LIMIT * 2).default([]),
  confidence_level: ConfidenceLevelSchema.default("medium"),
});
export type SynthesisRequest = z.input<typeof SynthesisRequestSchema>;
