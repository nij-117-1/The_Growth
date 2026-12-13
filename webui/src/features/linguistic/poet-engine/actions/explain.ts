// src/features/linguistic/poet-engine/actions/explain.ts
/**
 * Server Action for the Poet Engine (replaces POST /linguistic/poet_engine/explain).
 * Explains the "Soul" of a word using AI-driven poetic philology.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import {
  ConceptFormSchema,
  type ConceptFormValues,
  type ConceptResponse,
} from "../types";
import {
  POET_TOOL_DESCRIPTION,
  POET_TOOL_NAME,
  poetInstructions,
  poetOutputSchema,
} from "../lib/prompt";

const TEMPERATURE = 0.7;

export async function poetExplainAction(
  input: ConceptFormValues
): Promise<ConceptResponse> {
  const check = ConceptFormSchema.safeParse(input);
  if (!check.success) {
    throw new Error(
      `Invalid concept explanation request: ${check.error.issues.map((i) => i.message).join(", ")}`
    );
  }
  const values = check.data;

  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: poetInstructions,
    sections: [
      { label: "Target language", value: values.target_language },
      { label: "Native language", value: values.native_language },
      { label: "Concept word", value: values.concept_word },
      { label: "Poetic style", value: values.poetic_style },
      { label: "User mood", value: values.user_mood },
      { label: "User custom instruction", value: values.user_custom_instruction },
    ],
    schema: poetOutputSchema,
    toolName: POET_TOOL_NAME,
    toolDescription: POET_TOOL_DESCRIPTION,
    temperature: TEMPERATURE,
  });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
