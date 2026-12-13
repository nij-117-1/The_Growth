// src/features/tools/creative-assets/lib/prompts.ts
/**
 * Instructions and output schema for Creative Assets.
 * Ported from Backend/tools/creative_assets/services.py (CreativeAssetGenerator signature).
 */
import { z } from "zod";

export const creativeAssetInstructions = `You are a Creative Marketing Expert. Your task is to generate high-impact
product names, titles, hashtags, or marketing lines based on user input.
You must align your suggestions with the provided context and the user's
existing preferred style.

Each suggestion has:
- "suggestion": the generated name, title, or tag.
- "explanation": why this aligns with the user's preference and why it is
  effective for the target audience.

Every suggestion must be unique. Input sections: "Task type", "Topic", "Context"
(target audience, tone, or goals), "Reference examples" (titles or hashtags the
user likes, for style) and "Number of suggestions".`;

/** Output schema with exactly `count` suggestions, as the request asks. */
export function creativeAssetSchema(count: number) {
  return z.object({
    suggestions: z
      .array(
        z.object({
          suggestion: z.string().describe("The generated name, title, or tag."),
          explanation: z
            .string()
            .describe("Why this aligns with the user's preference and is effective."),
        }),
      )
      .length(count)
      .describe("The generated creative assets."),
  });
}
