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
// Server-side limits. The browser shrinks photos, but a caller can skip the browser.
const MAX_TEXT_CHARS = 5000;
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

/** Errors are returned, not thrown: production builds hide the message of a thrown action error. */
export type AnalyzeNutritionOutcome = { ok: true; data: NutritionAnalysis } | { ok: false; error: string };

export async function analyzeNutritionAction(
  file: File | null,
  foodText: string,
  quantity: string,
  goal: string,
): Promise<AnalyzeNutritionOutcome> {
  const trimmedText = foodText.trim();
  if (!file && !trimmedText) {
    return { ok: false, error: "Add a photo or type the foods you want checked." };
  }
  if (trimmedText.length > MAX_TEXT_CHARS || quantity.length > 200 || goal.length > 200) {
    return { ok: false, error: "Shorten the text: 5,000 characters for foods, 200 for quantity and goal." };
  }

  let images: { mimeType: string; base64: string }[] = [];
  if (file) {
    if (!file.type.startsWith("image/")) {
      return { ok: false, error: "File must be an image." };
    }
    if (file.size > MAX_PHOTO_BYTES) {
      return { ok: false, error: "This photo is too large. Choose a photo under 10 MB." };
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
    return { ok: false, error: result.error };
  }

  return { ok: true, data: result.data };
}
