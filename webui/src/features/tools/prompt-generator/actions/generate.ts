// src/features/tools/prompt-generator/actions/generate.ts
/**
 * Server Action for the Prompt Generator.
 * Generates or refines an LLM System Persona.
 */
"use server";

import { actionFailure } from "@/features/tools/lib/action-error";
import type { ActionResult } from "@/features/tools/lib/action-result";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import {
  PromptGeneratorFormSchema,
  type PersonaResponse,
  type PromptGeneratorFormValues,
} from "../types";
import { personaInstructions, personaSchema, randomSeed } from "../lib/prompts";

const TEMPERATURE = 0.5;

function lineItems(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export async function generatePersonaAction(
  input: PromptGeneratorFormValues,
): Promise<ActionResult<PersonaResponse>> {
  const parsed = PromptGeneratorFormSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: `Invalid prompt generator request: ${parsed.error.issues.map((i) => i.message).join(", ")}` };
  }
  try {
    const values = parsed.data;
    const seed = values.seed || randomSeed();

    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: personaInstructions,
      sections: [
        { label: "Scenario", value: values.scenario },
        { label: "Context", value: values.context },
        { label: "User instructions", value: values.user_instructions },
        { label: "Reference samples", value: lineItems(values.reference_samples).join("\n") },
        { label: "Past prompt", value: values.past_prompt },
        { label: "Seed", value: seed },
      ],
      schema: personaSchema,
      toolName: "return_system_persona",
      toolDescription: "Return the persona's professional name and its complete system prompt.",
      temperature: TEMPERATURE,
    });
    if (!result.ok) {
      console.error("Persona generation failed:", result.error);
      return { ok: false, error: result.error };
    }

    return {
      ok: true,
      data: {
        persona_name: result.data.persona_name,
        generated_persona_system_prompt: result.data.generated_persona_system_prompt,
        seed_used: seed,
      },
    };
  } catch (error) {
    return actionFailure(error, "Persona generation failed");
  }
}
