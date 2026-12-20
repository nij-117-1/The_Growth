// src/features/linguistic/translator/lib/format.ts
/**
 * Builds the Markdown document for a Translator result. Pure, so the on-screen card, the
 * Copy button and the Download button all show exactly the same text.
 */
import type { TranslationResponse } from "../types";

/** Cultural notes and rationale as Markdown sections (no translation). Empty when there are neither. */
export function translationNotesMarkdown(result: TranslationResponse): string {
  const sections: string[] = [];
  if (result.cultural_notes.trim()) {
    sections.push(`## Cultural Notes\n\n${result.cultural_notes.trim()}`);
  }
  if (result.rationale.trim()) {
    sections.push(`## Why This Translation\n\n${result.rationale.trim()}`);
  }
  return sections.join("\n\n---\n\n");
}

export function translationMarkdown(result: TranslationResponse): string {
  const translation = result.translated_text.trim()
    ? `## Translation\n\n> ${result.translated_text.trim().replace(/\n/g, "\n> ")}`
    : "## Translation\n\n_No translation returned._";
  const notes = translationNotesMarkdown(result);
  return notes ? [translation, notes].join("\n\n---\n\n") : translation;
}
