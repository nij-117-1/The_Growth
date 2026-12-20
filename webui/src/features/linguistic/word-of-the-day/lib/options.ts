// src/features/linguistic/word-of-the-day/lib/options.ts
/**
 * Form option lists for the Word of the Day tool.
 */
import type { FieldOption } from "@/features/learning/explainer/components/fields";
import { presetOptions, withRandom } from "@/lib/random-choice";

export const proficiencyOptions: FieldOption[] = withRandom([
  { value: "basic", label: "Basic" },
  { value: "academic", label: "Academic" },
  { value: "poetic", label: "Poetic" },
  { value: "slang", label: "Slang" },
]);

export const themeOptions: FieldOption[] = withRandom(
  presetOptions(["Nature", "Technology", "Food", "Travel", "Emotions", "Art", "Science", "Everyday life"]),
);
