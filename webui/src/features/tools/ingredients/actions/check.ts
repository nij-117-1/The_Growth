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
// Server-side limits. The browser shrinks photos, but a caller can skip the browser.
const MAX_TEXT_CHARS = 5000;
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

/** Errors are returned, not thrown: production builds hide the message of a thrown action error. */
export type CheckIngredientsOutcome =
  | { ok: true; data: IngredientAnalysisResponse }
  | { ok: false; error: string };

export async function checkIngredientsAction(
  file: File | null,
  manualText: string,
  avoid: string,
): Promise<CheckIngredientsOutcome> {
  const trimmedManualText = manualText.trim();
  const trimmedAvoid = avoid.trim();
  if (!file && !trimmedManualText) {
    return { ok: false, error: "Add a photo or type the ingredients to analyze." };
  }
  if (trimmedManualText.length > MAX_TEXT_CHARS || trimmedAvoid.length > 500) {
    return { ok: false, error: "Shorten the text: 5,000 characters for ingredients, 500 for things to avoid." };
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
    instructions: ingredientsInstructions,
    sections: [
      { label: "Manual text input", value: trimmedManualText },
      { label: "Things to avoid", value: trimmedAvoid },
    ],
    images,
    schema: ingredientsSchema,
    toolName: "report_ingredient_health",
    toolDescription:
      "Return the detected ingredients, risk factors, allergens, matches to avoid, uncertainty, summary, and health level (1-5).",
    orderRule: ingredientsOrder,
    temperature: TEMPERATURE,
  });
  if (!result.ok) {
    console.error("Ingredient analysis failed:", result.error);
    return { ok: false, error: result.error };
  }

  return {
    ok: true,
    data: { ...result.data, checked_for: trimmedAvoid, file_path: "", status: "success" },
  };
}
