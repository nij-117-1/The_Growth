// src/features/tools/creative-assets/actions/generate.ts
/**
 * Server Action for Creative Assets.
 * Generates creative marketing assets (names, hashtags, slogans, SEO titles).
 */
"use server";

import { actionFailure } from "@/features/tools/lib/action-error";
import type { ActionResult } from "@/features/tools/lib/action-result";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import {
  CreativeAssetsFormSchema,
  type CreativeAssetResponse,
  type CreativeAssetsFormValues,
} from "../types";
import { creativeAssetInstructions, creativeAssetSchema } from "../lib/prompts";
import { taskTypeOptions } from "../lib/options";
import { resolveChoice } from "@/lib/random-choice";

const TEMPERATURE = 0.4;

function lineItems(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export async function generateCreativeAssetsAction(
  input: CreativeAssetsFormValues,
): Promise<ActionResult<CreativeAssetResponse>> {
  const parsed = CreativeAssetsFormSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: `Invalid creative assets request: ${parsed.error.issues.map((i) => i.message).join(", ")}` };
  }
  try {
    const values = parsed.data;
    const count = values.number_of_suggestions;

    // Random becomes one real task type, so the output matches a known kind of asset.
    const taskType = resolveChoice(values.task_type, taskTypeOptions);

    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      instructions: creativeAssetInstructions,
      sections: [
        { label: "Task type", value: taskType },
        { label: "Topic", value: values.user_query },
        { label: "Context", value: values.context },
        { label: "Reference examples", value: lineItems(values.reference_examples).join("\n") },
        { label: "Number of suggestions", value: String(count) },
      ],
      schema: creativeAssetSchema(count),
      toolName: "return_creative_assets",
      toolDescription: `Return exactly ${count} creative asset suggestions, each with its explanation.`,
      temperature: TEMPERATURE,
    });
    if (!result.ok) {
      console.error("Creative asset generation failed:", result.error);
      return { ok: false, error: result.error };
    }

    return {
      ok: true,
      data: { suggestions: result.data.suggestions, task_type: taskType },
    };
  } catch (error) {
    return actionFailure(error, "Creative asset generation failed");
  }
}
