// src/features/practice/visual-feedback/lib/schema.ts
/**
 * Model output for a critique. Field order matters: observations are written first, then each
 * criterion's observation before its rating. orderRule makes runStructured reject a rating that
 * appears before any observation.
 */
import { z } from "zod";
import type { OrderRule } from "@/features/ai/lib/structured";

export const feedbackSchema = z.object({
  overall_observations: z.string().describe("What you can see in the image, in 2-4 sentences. Describe before judging."),
  criteria: z
    .array(
      z.object({
        criterion: z.string().describe("The rubric key exactly as given, for example proportion."),
        observation: z.string().describe("What you see for this criterion. Write this before the rating."),
        rating: z.number().int().min(1).max(5).describe("1 = needs a lot of work, 3 = solid, 5 = excellent for this level."),
      }),
    )
    .describe("One entry per rubric criterion, in rubric order."),
  strengths: z.array(z.string()).describe("The top 2-3 strengths, each one short sentence."),
  fixes: z.array(z.string()).describe("The top 2 fixes, most important first, each specific and doable."),
  drill: z.string().describe("One concrete drill for the next session, with how long and what to look for."),
  cannot_tell: z.string().describe("What cannot be judged from a photo of this skill, in plain words."),
  since_last: z
    .string()
    .describe("Only when a previous attempt is given: for each earlier fix, say whether this photo shows it addressed. Otherwise an empty string."),
});

export type FeedbackModelOutput = z.infer<typeof feedbackSchema>;

export const feedbackOrder: OrderRule = {
  reasoning: ["overall_observations", "observation"],
  numeric: ["rating"],
};
