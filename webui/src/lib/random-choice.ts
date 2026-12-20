// src/lib/random-choice.ts
/**
 * The "Random" choice for linguistic forms. A dropdown starts on Random, and "Other / Custom"
 * (added by CustomSelectField) lets the user type their own value. The server turns Random into
 * a note that asks the model to choose. Pure, so it is safe on the server and in the browser.
 */
import { z } from "zod";
import type { FieldOption } from "@/features/learning/explainer/components/fields";

export const RANDOM_CHOICE = "random";

/** Lets a fixed-value form field also accept Random. Use it on the form schema, not the request schema. */
export function orRandom<T extends z.ZodType>(schema: T) {
  return z.union([schema, z.literal(RANDOM_CHOICE)]);
}

export const randomOption: FieldOption = { value: RANDOM_CHOICE, label: "Random" };

/** Random first, then the presets. */
export function withRandom(options: FieldOption[]): FieldOption[] {
  return [randomOption, ...options];
}

/** Turns plain preset strings into dropdown options (the label is the value). */
export function presetOptions(values: string[]): FieldOption[] {
  return values.map((value) => ({ value, label: value }));
}

/**
 * Server-side: turns Random into one real preset, picked at random, so the saved result shows the
 * option that was used. Use it where the options are fixed values (styles, categories, types).
 */
export function resolveChoice(value: string, options: { value: string }[]): string {
  if (value !== RANDOM_CHOICE) return value;
  const presets = options.filter((option) => option.value !== RANDOM_CHOICE);
  if (presets.length === 0) return value;
  return presets[Math.floor(Math.random() * presets.length)].value;
}

/** The value as typed, or the note when it is Random or empty. */
export function choiceText(value: string | undefined | null, randomNote: string): string {
  const trimmed = (value ?? "").trim();
  return trimmed && trimmed !== RANDOM_CHOICE ? trimmed : randomNote;
}
