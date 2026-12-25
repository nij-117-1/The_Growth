// src/features/learning/motivation/lib/generate.ts
/**
 * Server-only model calls for Motivation & Reflection. Ports the two DSPy
 * signatures in Backend/learning/motivation/services.py: each docstring is the
 * instruction, each field description is the field guidance.
 */
import { newSeed } from "@/lib/seed";
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/learning/lib/structured";
import type {
  MotivationRequest,
  MotivationResponse,
  ReflectionRequest,
  ReflectionResponse,
} from "../types";

const QUOTE_INSTRUCTIONS = `You are a world-class motivational coach and philosopher. Your goal is to provide a highly personalized, impactful quote based on the user's current emotional state and the specific date and context.

Write each field:
- quote: the generated motivational quote, in the requested quote style.
- author_persona: an invented voice for the quote (for example "The Stoic Path" or "The Modern Hustler"). Write the quote yourself. Never name a real or historical person and never present the words as something someone said.
- actionable_insight: one sentence with a micro-habit or action the user can take right now.`;

const quoteSchema = z.object({
  quote: z.string(),
  author_persona: z.string(),
  actionable_insight: z.string(),
});

/** Local calendar date as YYYY-MM-DD, the same format Python's date.today() gives. */
function todayString(): string {
  return new Date().toLocaleDateString("en-CA");
}

export async function generateQuote(input: MotivationRequest): Promise<MotivationResponse> {
  const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
  const currentDate = todayString();
  const result = await runStructured({
    client,
    modelName,
    instructions: QUOTE_INSTRUCTIONS,
    sections: [
      { label: "Seed topic", value: input.seed_topic },
      { label: "Variation seed (use it to vary ideas, examples and wording on every run)", value: newSeed("quote") },
      { label: "Current date", value: currentDate },
      { label: "Quote style", value: input.quote_type },
      { label: "How the user feels", value: input.user_feeling },
    ],
    schema: quoteSchema,
    toolName: "return_motivational_quote",
    toolDescription: "Return the quote, the author persona, and the actionable insight.",
    temperature: 0.8,
  });
  if (!result.ok) throw new Error(result.error);
  return {
    ...result.data,
    current_date: currentDate,
    source: "llm",
    seed_topic: input.seed_topic,
    quote_type: input.quote_type,
  };
}

const REFLECTION_INSTRUCTIONS = `You are a compassionate journaling coach. Your mission is to help users move from reactive thinking to deep self-awareness. Use the user's mood and goals to craft questions that bypass surface-level answers.

Write each field:
- prompts: exactly 3 powerful, open-ended questions designed for deep journaling.
- perspective_shift: one transformative "What if" sentence that reframes the user's current challenge.`;

const reflectionSchema = z.object({
  prompts: z.array(z.string()).length(3),
  perspective_shift: z.string(),
});

export async function generateReflection(input: ReflectionRequest): Promise<ReflectionResponse> {
  const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
  const result = await runStructured({
    client,
    modelName,
    instructions: REFLECTION_INSTRUCTIONS,
    sections: [
      { label: "Current mood", value: input.current_mood },
      { label: "Goal or value to focus on", value: input.goal_alignment },
      { label: "Recent patterns", value: input.recent_patterns || "No specific patterns recorded." },
    ],
    schema: reflectionSchema,
    toolName: "return_reflection_prompts",
    toolDescription: "Return three journaling prompts and the perspective shift.",
    temperature: 0.5,
  });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
