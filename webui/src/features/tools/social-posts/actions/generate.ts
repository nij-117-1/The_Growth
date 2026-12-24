// src/features/tools/social-posts/actions/generate.ts
/**
 * Server Action for the Social Media Post generator.
 * Generates platform-specific social media post suggestions.
 */
"use server";

import { actionFailure } from "@/features/tools/lib/action-error";
import type { ActionResult } from "@/features/tools/lib/action-result";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import {
  SocialPostFormSchema,
  type SocialPostFormValues,
  type SocialPostResponse,
} from "../types";
import { socialPostInstructions, socialPostSchema } from "../lib/prompts";
import { platformOptions } from "../lib/options";
import { resolveChoice } from "@/lib/random-choice";

const TEMPERATURE = 0.7;

export async function generateSocialPostsAction(
  input: SocialPostFormValues,
): Promise<ActionResult<SocialPostResponse>> {
  const parsed = SocialPostFormSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: `Invalid social posts request: ${parsed.error.issues.map((i) => i.message).join(", ")}` };
  }
  try {
    const values = parsed.data;
    const count = values.num_suggestions;

    // Random becomes one real platform, so the post is written for a known platform.
    const platform = resolveChoice(values.platform, platformOptions);

    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      instructions: socialPostInstructions,
      sections: [
        { label: "System prompt", value: values.system_prompt },
        { label: "Platform", value: platform },
        { label: "User query", value: values.user_query },
        { label: "Chat history", value: values.chat_history },
        { label: "Liked post examples", value: values.liked_post_examples },
        { label: "Number of suggestions", value: String(count) },
      ],
      schema: socialPostSchema(count),
      toolName: "return_post_suggestions",
      toolDescription: `Return a short strategy message and exactly ${count} post variants.`,
      temperature: TEMPERATURE,
    });
    if (!result.ok) {
      console.error("Social post generation failed:", result.error);
      return { ok: false, error: result.error };
    }

    return {
      ok: true,
      data: {
        user_message: result.data.user_message,
        post_suggestions: result.data.post_suggestions,
        platform,
      },
    };
  } catch (error) {
    return actionFailure(error, "Social post generation failed");
  }
}
