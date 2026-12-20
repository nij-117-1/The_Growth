// src/features/practice/joke-coach/lib/choice.ts
/**
 * "Random" and an empty custom value both mean "let the model choose". Pure, so the client
 * (defaults) and the server (prompt sections) can both import it.
 */

export const RANDOM_CHOICE = "random";

/** Returns the user's value, or the note that tells the model to choose when it is random or empty. */
export function choiceText(value: string | undefined | null, randomNote: string): string {
  const trimmed = value?.trim() ?? "";
  return trimmed && trimmed !== RANDOM_CHOICE ? trimmed : randomNote;
}
