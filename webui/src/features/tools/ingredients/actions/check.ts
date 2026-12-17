// src/features/tools/ingredients/actions/check.ts
/**
 * Server Action for the Ingredients Checker.
 * Reads a photo of a product's ingredients list (plus optional manual text)
 * and returns a health analysis. The image is sent to the model and not stored.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { type IngredientAnalysisResponse } from "../types";
import { ingredientsInstructions, ingredientsOrder, ingredientsSchema } from "../lib/prompts";

const TEMPERATURE = 0.1;

export async function checkIngredientsAction(
  file: File | null,
  manualText: string,
): Promise<IngredientAnalysisResponse> {
  const trimmedManualText = manualText.trim();
  if (!file && !trimmedManualText) {
    throw new Error("Add a photo or type the ingredients to analyze.");
  }

  let images: { mimeType: string; base64: string }[] = [];
  if (file) {
    if (!file.type.startsWith("image/")) {
      throw new Error("File must be an image.");
    }
    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    images = [{ mimeType: file.type, base64 }];
  }

  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: ingredientsInstructions,
    sections: [{ label: "Manual text input", value: trimmedManualText }],
    images,
    schema: ingredientsSchema,
    toolName: "report_ingredient_health",
    toolDescription:
      "Return the detected ingredients, risk factors, summary, and health level (1-5) for the product.",
    orderRule: ingredientsOrder,
    temperature: TEMPERATURE,
  });
  if (!result.ok) {
    console.error("Ingredient analysis failed:", result.error);
    throw new Error(result.error);
  }

  return {
    extracted_ingredients: result.data.extracted_ingredients,
    health_level: result.data.health_level,
    risk_factors: result.data.risk_factors,
    summary_analysis: result.data.summary_analysis,
    file_path: "",
    status: "success",
  };
}
