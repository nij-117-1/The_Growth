// src/features/tools/social-posts/actions/generate.ts
/**
 * Server Action for the Social Media Post generator.
 * Generates platform-specific social media post suggestions.
 */
"use server";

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
): Promise<SocialPostResponse> {
  const parsed = SocialPostFormSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(
      `Invalid social posts request: ${parsed.error.issues.map((i) => i.message).join(", ")}`,
    );
  }
  const values = parsed.data;
  const count = values.num_suggestions;

  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: socialPostInstructions,
    sections: [
      { label: "System prompt", value: values.system_prompt },
      // Random becomes one real platform, so the post is written for a known platform.
      { label: "Platform", value: resolveChoice(values.platform, platformOptions) },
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
    throw new Error(result.error);
  }

  return {
    user_message: result.data.user_message,
    post_suggestions: result.data.post_suggestions,
  };
}
