// src/features/practice/bias-inoculator/lib/schema.ts
/**
 * Output schema for the bias scenario. Property order is the order the model writes the fields.
 * Field guidance from the Python OutputField descriptions is kept in .describe().
 */
import { z } from "zod";

export const biasScenarioOutput = z.object({
  scenario_setup: z.string().describe("A stealthy scenario that ends with a question for the user."),
  intuitive_trap: z.string().describe("The 'gut feeling' or biased answer the user likely had."),
  rational_analysis: z
    .string()
    .describe("Detailed breakdown of how the bias works and what the rational path is."),
  real_world_application: z
    .string()
    .describe("A practical tip for spotting this specific bias in their work/life."),
});
