// src/features/practice/socratic/lib/schema.ts
/**
 * Output schema for the Socratic challenge. Field order is the order the model writes the fields.
 */
import { z } from "zod";

export const socraticOutput = z.object({
  logical_fallacy_check: z.string(),
  falsification_question: z.string().min(1),
  edge_case_scenario: z.string().min(1),
  refined_perspective: z.string().min(1),
});
