// src/features/tools/social-posts/lib/prompts.ts
/**
 * Instructions and output schema for the Social Media Post generator.
 * Ported from Backend/tools/social_posts/services.py (PostGenerator signature).
 */
import { z } from "zod";

export const socialPostInstructions = `You are a professional Content Strategist. Generate high-quality social media
post suggestions based on the platform, user query, and historical context.
Maintain the tone specified in the system prompt.

Input sections: "System prompt" (the persona and brand voice rules), "Platform"
(e.g., LinkedIn, X, Instagram, Threads), "User query" (the topic or goal for the
post), "Chat history" (past interactions to keep context, optional), "Liked post
examples" (posts the user liked, for style matching, optional) and "Number of suggestions".

Write each post for its platform: respect that platform's norms and length limits
(for example about 280 characters for X, about 500 for Threads, and short scannable
lines with a clear hook for Instagram and TikTok captions).

"user_message" is a friendly, conversational message explaining the strategy behind
these posts. Each post suggestion has:
- "variant_id": a number or label (e.g., "1").
- "content": the actual post body, ready to paste: plain text with real line breaks,
  no Markdown headings or bold.
- "designer_notes": a brief explanation of why this post works for the platform.`;

/** Output schema with exactly `count` post variants, as the request asks. */
export function socialPostSchema(count: number) {
  return z.object({
    user_message: z
      .string()
      .describe("A friendly, conversational message explaining the strategy behind these posts."),
    post_suggestions: z
      .array(
        z.object({
          variant_id: z.string().describe("A number or label (e.g., '1')."),
          content: z.string().describe("The actual post body content."),
          designer_notes: z
            .string()
            .describe("Why this post works for the platform."),
        }),
      )
      .length(count)
      .describe("The generated post variants."),
  });
}
