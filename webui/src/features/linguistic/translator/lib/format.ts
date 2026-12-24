/** Builds the Markdown file for Download. Pure. */
import type { TranslationResponse } from "../types";

export function translationMarkdown(result: TranslationResponse): string {
  const quote = (text: string) => `> ${text.trim().replace(/\n/g, "\n> ")}`;
  const sections: string[] = [];
  if (result.source_text.trim()) {
    sections.push(`## ${result.source_language || "Original"}\n\n${quote(result.source_text)}`);
  }
  sections.push(`## ${result.target_language || "Translation"}\n\n${quote(result.translated_text)}`);
  if (result.pronunciation.trim()) sections.push(`## Pronunciation\n\n${result.pronunciation.trim()}`);
  if (result.key_phrases.length) {
    const lines = result.key_phrases.map(
      (item) => `- **${item.phrase}**${item.reading ? ` (${item.reading})` : ""}: ${item.meaning}`
    );
    sections.push(`## Key Phrases\n\n${lines.join("\n")}`);
  }
  if (result.cultural_notes.trim()) sections.push(`## Cultural Notes\n\n${result.cultural_notes.trim()}`);
  if (result.rationale.trim()) sections.push(`## Why This Translation\n\n${result.rationale.trim()}`);
  return `${sections.join("\n\n")}\n`;
}
