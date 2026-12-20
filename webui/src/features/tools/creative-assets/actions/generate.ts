// src/features/tools/creative-assets/actions/generate.ts
/**
 * Server Action for Creative Assets.
 * Generates creative marketing assets (names, hashtags, slogans, SEO titles).
 */
"use server";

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
): Promise<CreativeAssetResponse> {
  const parsed = CreativeAssetsFormSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(
      `Invalid creative assets request: ${parsed.error.issues.map((i) => i.message).join(", ")}`,
    );
  }
  const values = parsed.data;
  const count = values.number_of_suggestions;

  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: creativeAssetInstructions,
    sections: [
      // Random becomes one real task type, so the output matches a known kind of asset.
      { label: "Task type", value: resolveChoice(values.task_type, taskTypeOptions) },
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
    throw new Error(result.error);
  }

  return { suggestions: result.data.suggestions };
}
