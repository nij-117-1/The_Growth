// src/features/learning/motivation/actions/quote.ts
/**
 * Server Action for the motivational quote. Validates the form, then either asks the
 * signed-in user's model for a personalized quote ("llm") or fetches a random quote from
 * the ZenQuotes API ("api"), which uses no model.
 */
"use server";

import { unstable_rethrow } from "next/navigation";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { safeParse } from "@/lib/validate";
import type { ActionOutcome } from "../lib/outcome";
import { resolveChoice } from "@/lib/random-choice";
import { requestZenQuote } from "@/features/dashboard/lib/quote-api";
import {
  MotivationQuoteFormSchema,
  MotivationRequestSchema,
  type MotivationQuoteFormValues,
  type MotivationRequest,
  type MotivationResponse,
} from "../types";
import { quoteTypeOptions, seedTopicOptions } from "../lib/options";
import { generateQuote } from "../lib/generate";

export async function motivationQuoteAction(input: MotivationQuoteFormValues): Promise<ActionOutcome<MotivationResponse>> {
  await validateIdentity();
  try {
    return { ok: true, data: await makeQuote(input) };
  } catch (error) {
    unstable_rethrow(error);
    return { ok: false, error: error instanceof Error ? error.message : "No quote could be made. Please try again." };
  }
}

async function makeQuote(input: MotivationQuoteFormValues): Promise<MotivationResponse> {
  const form = safeParse(MotivationQuoteFormSchema, input, "Invalid motivation request");

  if (form.quote_source === "api") {
    const quote = await requestZenQuote({ keyword: form.api_keyword, author: form.api_author });
    return {
      quote: quote.text,
      author_persona: quote.author,
      actionable_insight: "",
      source: "api",
    };
  }

  // Random becomes one real preset, so the result shows the seed and style that were used.
  const payload: MotivationRequest = {
    seed_topic: resolveChoice(form.seed_topic, seedTopicOptions),
    quote_type: resolveChoice(form.quote_type, quoteTypeOptions),
    user_feeling: form.user_feeling,
  };
  safeParse(MotivationRequestSchema, payload, "Invalid motivation payload");

  return generateQuote(payload);
}
