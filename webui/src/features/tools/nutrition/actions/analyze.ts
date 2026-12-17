// src/features/tools/nutrition/actions/analyze.ts
/**
 * Server Action for the Vitamin & Nutrition Checker.
 * Takes an optional photo (label or food) plus typed foods, quantity, and goal,
 * and returns a nutrient breakdown. Images are sent to the model and not stored.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import type { NutritionAnalysis } from "../types";
import { nutritionInstructions, nutritionOrder, nutritionSchema } from "../lib/prompts";

const TEMPERATURE = 0.1;

export async function analyzeNutritionAction(
  file: File | null,
  foodText: string,
  quantity: string,
  goal: string,
): Promise<NutritionAnalysis> {
  const trimmedText = foodText.trim();
  if (!file && !trimmedText) {
    throw new Error("Add a photo or type the foods you want checked.");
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
    instructions: nutritionInstructions,
    sections: [
      { label: "Typed foods or label text", value: trimmedText },
      { label: "Quantity or serving", value: quantity },
      { label: "Goal", value: goal },
    ],
    images,
    schema: nutritionSchema,
    toolName: "report_nutrition",
    toolDescription:
      "Return the foods checked, a nutrient breakdown with daily-value percentages, vitamin highlights, likely gaps, cautions, a summary, and a 1-5 health score.",
    orderRule: nutritionOrder,
    temperature: TEMPERATURE,
  });

  if (!result.ok) {
    console.error("Nutrition analysis failed:", result.error);
    throw new Error(result.error);
  }

  return result.data;
}
