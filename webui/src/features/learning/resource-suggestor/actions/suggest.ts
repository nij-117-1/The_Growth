// src/features/learning/resource-suggestor/actions/suggest.ts
/**
 * Server Action for learning resource suggestions. Validates the form, then asks
 * the signed-in user's model for resources matched to the learner's background.
 */
"use server";

import { safeParse } from "@/lib/validate";
import {
  ResourceSuggestorFormSchema,
  ResourceSuggestorRequestSchema,
  type ResourceSuggestorFormValues,
  type ResourceSuggestorRequest,
  type ResourceSuggestorResponse,
} from "../types";
import { generateResourceSuggestions } from "../lib/generate";

export async function resourceSuggestAction(
  input: ResourceSuggestorFormValues
): Promise<ResourceSuggestorResponse> {
  safeParse(ResourceSuggestorFormSchema, input, "Invalid resource suggest request");

  const payload: ResourceSuggestorRequest = {
    background_subject: input.background_subject,
    target_topic: input.target_topic,
    additional_preferences:
      [
        input.preferred_format && input.preferred_format !== "any"
          ? `Preferred format: ${input.preferred_format}.`
          : "",
        input.additional_preferences,
      ]
        .filter(Boolean)
        .join(" ") || undefined,
  };
  safeParse(ResourceSuggestorRequestSchema, payload, "Invalid resource suggest payload");

  return generateResourceSuggestions(payload);
}
