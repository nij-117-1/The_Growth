// src/features/linguistic/idioms/lib/options.ts
/**
 * Form option lists for the Idioms tool.
 */
import type { FieldOption } from "@/features/learning/explainer/components/fields";
import { presetOptions, withRandom } from "@/lib/random-choice";

export const themeOptions: FieldOption[] = withRandom(
  presetOptions([
    "Success and Hard Work",
    "Friendship",
    "Time",
    "Love",
    "Food",
    "Weather",
    "Money",
    "Courage",
    "Family",
    "Learning",
  ]),
);

export const proficiencyOptions: FieldOption[] = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
  { value: "native-aspirant", label: "Native Aspirant" },
];
