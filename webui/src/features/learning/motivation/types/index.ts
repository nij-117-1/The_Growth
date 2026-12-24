// src/features/learning/motivation/types/index.ts
/**
 * Zod schemas + TypeScript types for the Motivation & Reflection API
 * (Backend/learning/motivation/api.md).
 */
import { z } from "zod";

export const quoteTypes = ["stoic", "modern", "poetic", "tough-love"] as const;

export const QuoteTypeSchema = z.enum(quoteTypes);

// ---------------------------------------------------------------------------
// Quote (POST /learning/motivation/generate)
// ---------------------------------------------------------------------------

// "llm" writes a personalized quote with the user's model. "api" fetches a random quote from ZenQuotes.
export const QuoteSourceSchema = z.enum(["llm", "api"]);
export type QuoteSource = z.infer<typeof QuoteSourceSchema>;

// Quote style accepts presets, Random (resolved on the server), or a custom style.
// The AI-only fields are required only for the "llm" source, so a hidden empty field cannot block the API source.
export const MotivationQuoteFormSchema = z
  .object({
    quote_source: QuoteSourceSchema.catch("llm"),
    seed_topic: z.string().trim().max(200),
    quote_type: z.string().trim().max(100),
    user_feeling: z.string().trim().max(500),
    // Optional filters for the Quote API source. Empty means any quote.
    api_keyword: z.string().trim().max(100).catch(""),
    api_author: z.string().trim().max(100).catch(""),
  })
  .superRefine((value, ctx) => {
    if (value.quote_source !== "llm") return;
    if (!value.seed_topic) ctx.addIssue({ code: "custom", path: ["seed_topic"], message: "Seed topic is required" });
    if (!value.quote_type) ctx.addIssue({ code: "custom", path: ["quote_type"], message: "Quote style is required" });
    if (!value.user_feeling) ctx.addIssue({ code: "custom", path: ["user_feeling"], message: "How you feel is required" });
  });
export type MotivationQuoteFormValues = z.infer<typeof MotivationQuoteFormSchema>;

export const MotivationRequestSchema = z.object({
  seed_topic: z.string().trim().min(1),
  quote_type: z.string().trim().min(1).max(100),
  user_feeling: z.string().trim().min(1),
});
export type MotivationRequest = z.infer<typeof MotivationRequestSchema>;

// source, seed_topic and quote_type are optional so results saved before they existed still load.
// seed_topic and quote_type hold the preset that was actually used, so a Random pick is visible.
export const MotivationResponseSchema = z.object({
  quote: z.string(),
  author_persona: z.string(),
  actionable_insight: z.string(),
  current_date: z.string().optional(),
  source: QuoteSourceSchema.optional(),
  seed_topic: z.string().optional(),
  quote_type: z.string().optional(),
});
export type MotivationResponse = z.infer<typeof MotivationResponseSchema>;

// ---------------------------------------------------------------------------
// Reflect (POST /learning/motivation/reflect)
// ---------------------------------------------------------------------------

export const ReflectionFormSchema = z.object({
  current_mood: z.string().trim().min(1, "Your current mood is required").max(500),
  goal_alignment: z.string().trim().min(1, "Goal or value is required").max(500),
  recent_patterns: z.string().trim().max(1000).default(""),
});
export type ReflectionFormValues = z.infer<typeof ReflectionFormSchema>;

export const ReflectionRequestSchema = z.object({
  current_mood: z.string().trim().min(1),
  goal_alignment: z.string().trim().min(1),
  recent_patterns: z.string().trim().optional(),
});
export type ReflectionRequest = z.infer<typeof ReflectionRequestSchema>;

export const ReflectionResponseSchema = z.object({
  prompts: z.array(z.string()).default([]),
  perspective_shift: z.string(),
  /** What the learner wrote under each prompt, by prompt position. Never sent to the model. */
  answers: z.array(z.string()).optional(),
});
export type ReflectionResponse = z.infer<typeof ReflectionResponseSchema>;
