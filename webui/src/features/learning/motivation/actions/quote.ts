// src/features/learning/motivation/actions/quote.ts
/**
 * Server Action for the motivational quote. Validates the form, then asks the
 * signed-in user's model for a personalized quote.
 */
"use server";

import { safeParse } from "@/lib/validate";
import { resolveChoice } from "@/lib/random-choice";
import {
  MotivationQuoteFormSchema,
  MotivationRequestSchema,
  type MotivationQuoteFormValues,
  type MotivationRequest,
  type MotivationResponse,
} from "../types";
import { quoteTypeOptions, seedTopicOptions } from "../lib/options";
import { generateQuote } from "../lib/generate";

export async function motivationQuoteAction(
  input: MotivationQuoteFormValues
): Promise<MotivationResponse> {
  safeParse(MotivationQuoteFormSchema, input, "Invalid motivation request");

  // Random becomes one real preset, so the result shows the seed and style that were used.
  const payload: MotivationRequest = {
    seed_topic: resolveChoice(input.seed_topic, seedTopicOptions),
    quote_type: resolveChoice(input.quote_type, quoteTypeOptions),
    user_feeling: input.user_feeling,
  };
  safeParse(MotivationRequestSchema, payload, "Invalid motivation payload");

  return generateQuote(payload);
}
