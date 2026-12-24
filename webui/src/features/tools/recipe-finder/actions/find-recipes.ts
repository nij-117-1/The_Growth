// src/features/tools/recipe-finder/actions/find-recipes.ts
/**
 * Server Action for the What Can I Cook? recipe finder.
 * Reads an optional photo of food items plus typed items and preferences, and
 * returns recipes that use them. Images are sent to the model and not stored.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import type { RecipeFinderResult } from "../types";
import { recipeFinderInstructions, recipeFinderSchema } from "../lib/prompts";
import { RANDOM_CHOICE } from "@/lib/random-choice";

const TEMPERATURE = 0.4;
// Server-side limits. The browser shrinks photos, but a caller can skip the browser.
const MAX_ITEMS_CHARS = 2000;
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

/** Errors are returned, not thrown: production builds hide the message of a thrown action error. */
export type FindRecipesOutcome = { ok: true; data: RecipeFinderResult } | { ok: false; error: string };

export async function findRecipesAction(
  file: File | null,
  itemsText: string,
  preferences: {
    meal: string;
    max_time: string;
    skill: string;
    servings: string;
    diet: string;
    cuisine: string;
  },
): Promise<FindRecipesOutcome> {
  const trimmedItems = itemsText.trim();
  if (!file && !trimmedItems) {
    return { ok: false, error: "Add a photo or list the food you have." };
  }
  if (trimmedItems.length > MAX_ITEMS_CHARS) {
    return { ok: false, error: "Shorten the food list to 2,000 characters or fewer." };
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
    instructions: recipeFinderInstructions,
    sections: [
      { label: "Food items I have (typed)", value: trimmedItems },
      { label: "Meal type", value: preferences.meal },
      { label: "Maximum cooking time", value: preferences.max_time },
      { label: "My cooking skill", value: preferences.skill },
      { label: "Servings", value: preferences.servings },
      { label: "Diet and restrictions", value: preferences.diet },
      // Random (or a blank custom box) lets the model pick a cuisine that suits the food.
      {
        label: "Cuisine preference",
        value:
          preferences.cuisine === RANDOM_CHOICE || !preferences.cuisine.trim()
            ? "Random: choose a cuisine that suits the ingredients and the meal."
            : preferences.cuisine,
      },
    ],
    images,
    schema: recipeFinderSchema,
    toolName: "report_recipes",
    toolDescription:
      "Return the detected food items, a short pantry summary, up to five recipes that use them (with missing items, steps, time, and difficulty), and a summary.",
    temperature: TEMPERATURE,
  });

  if (!result.ok) {
    console.error("Recipe search failed:", result.error);
    return { ok: false, error: result.error };
  }

  return { ok: true, data: { ...result.data, restrictions_used: preferences.diet.trim() } };
}
