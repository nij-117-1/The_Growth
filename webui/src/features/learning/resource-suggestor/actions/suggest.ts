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
  type ResourceSuggestorRunInput,
  type ResourceSuggestorRequest,
  type ResourceSuggestorResponse,
} from "../types";
import { REFINEMENTS } from "../lib/refinements";
import { generateResourceSuggestions } from "../lib/generate";
import { generateWebResourceSuggestions } from "../lib/web-generate";

export async function resourceSuggestAction(
  input: ResourceSuggestorRunInput
): Promise<ResourceSuggestorResponse> {
  const { refinement, ...form } = input;
  const valid = safeParse(ResourceSuggestorFormSchema, form, "Invalid resource suggest request");

  const payload: ResourceSuggestorRequest = {
    background_subject: form.background_subject,
    target_topic: form.target_topic,
    additional_preferences:
      [
        form.preferred_format && form.preferred_format !== "any"
          ? `Preferred format: ${form.preferred_format}.`
          : "",
        form.additional_preferences,
        refinement ? REFINEMENTS[refinement].constraint : "",
      ]
        .filter(Boolean)
        .join(" ") || undefined,
  };
  safeParse(ResourceSuggestorRequestSchema, payload, "Invalid resource suggest payload");

  return valid.search_mode === "llm"
    ? generateResourceSuggestions(payload)
    : generateWebResourceSuggestions(payload);
}
