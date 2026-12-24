// src/features/learning/resource-suggestor/actions/suggest.ts
/**
 * Server Action for learning resource suggestions. Validates the form, then asks
 * the signed-in user's model for resources matched to the learner's background.
 */
"use server";

import { unstable_rethrow } from "next/navigation";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { safeParse } from "@/lib/validate";
import {
  ResourceSuggestorFormSchema,
  ResourceSuggestorRequestSchema,
  RefinementIdSchema,
  type ResourceSuggestorRunInput,
  type ResourceSuggestorRequest,
  type ResourceSuggestorResponse,
} from "../types";
import { REFINEMENTS } from "../lib/refinements";
import { generateResourceSuggestions } from "../lib/generate";
import { generateWebResourceSuggestions } from "../lib/web-generate";

/** Errors come back as values: production replaces thrown Server Action messages with a generic one. */
export async function resourceSuggestAction(
  input: ResourceSuggestorRunInput
): Promise<{ ok: true; data: ResourceSuggestorResponse } | { ok: false; error: string }> {
  await validateIdentity();
  try {
    return { ok: true, data: await suggest(input) };
  } catch (error) {
    unstable_rethrow(error);
    return { ok: false, error: error instanceof Error ? error.message : "No suggestions could be made. Please try again." };
  }
}

async function suggest(input: ResourceSuggestorRunInput): Promise<ResourceSuggestorResponse> {
  const { refinement: rawRefinement, ...form } = input;
  const refinement = safeParse(RefinementIdSchema.optional(), rawRefinement, "Invalid refinement");
  const valid = safeParse(ResourceSuggestorFormSchema, form, "Invalid resource suggest request");

  const payload: ResourceSuggestorRequest = {
    background_subject: valid.background_subject,
    target_topic: valid.target_topic,
    additional_preferences:
      [
        valid.preferred_format && valid.preferred_format !== "any"
          ? `Preferred format: ${valid.preferred_format}.`
          : "",
        valid.additional_preferences,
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
