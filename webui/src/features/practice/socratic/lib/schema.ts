/**
 * Output schemas for the Socratic challenge and wrap-up. Field order is the
 * order the model writes the fields.
 */
import { z } from "zod";

const text = z.string().min(1);

export const socraticChallengeOutput = z.object({
  logical_fallacy_check: z.string(),
  hidden_assumption: text,
  strongest_counterargument: text,
  both_sides_view: text,
  probing_question: text,
});

export const socraticSynthesisOutput = z.object({
  strongest_case_for_user_view: text,
  strongest_case_against_user_view: text,
  shared_ground: text,
  unresolved_questions: z.array(text),
  refined_position: text,
});
