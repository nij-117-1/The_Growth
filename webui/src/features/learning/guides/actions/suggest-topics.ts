// src/features/learning/guides/actions/suggest-topics.ts
/**
 * Server Action for next-topic recommendations. Validates the form, then asks
 * the signed-in user's model for topics that do not repeat earlier suggestions.
 */
"use server";

import { safeParse } from "@/lib/validate";
import {
  SuggestTopicsFormSchema,
  WhatToLearnRequestSchema,
  type SuggestTopicsFormValues,
  type WhatToLearnRequest,
  type WhatToLearnResponse,
} from "../types";
import { generateNextTopics } from "../lib/generate";
import { splitLines } from "../lib/text";

export async function suggestTopicsAction(
  input: SuggestTopicsFormValues
): Promise<WhatToLearnResponse> {
  safeParse(SuggestTopicsFormSchema, input, "Invalid topic suggestions request");

  const payload: WhatToLearnRequest = {
    broader_topic: input.broader_topic,
    specific_interest: input.specific_interest,
    learned_before: input.learned_before,
    topic_level: input.topic_level,
    ...(splitLines(input.previous_suggestions).length
      ? { previous_suggestions: splitLines(input.previous_suggestions) }
      : {}),
    ...(input.custom_user_input.trim()
      ? { custom_user_input: input.custom_user_input.trim() }
      : {}),
  };
  safeParse(WhatToLearnRequestSchema, payload, "Invalid topic suggestions payload");

  return generateNextTopics(payload);
}
