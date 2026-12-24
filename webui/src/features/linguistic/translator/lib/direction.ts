/** Pure helpers for the translation direction and the "is this result out of date" check. */
import type { TranslationDirection, TranslationFormValues } from "../types";

export function directionLanguages(
  direction: TranslationDirection,
  pair: { nativeLanguage: string; targetLanguage: string }
): { from: string; to: string } {
  return direction === "to_native"
    ? { from: pair.targetLanguage, to: pair.nativeLanguage }
    : { from: pair.nativeLanguage, to: pair.targetLanguage };
}

/** Everything that changes the translation. Two equal keys mean the result still matches the form. */
export function requestKey(values: TranslationFormValues, from: string, to: string): string {
  return JSON.stringify([
    (values.text_to_translate ?? "").trim(),
    from,
    to,
    values.tone,
    (values.reference_material ?? "").trim(),
    (values.custom_instructions ?? "").trim(),
  ]);
}
