// src/features/linguistic/word-of-the-day/lib/format.ts
/**
 * Pure helpers for the Word of the Day: the Markdown body shown in the result
 * cards, the full text used for copy and download, and the learner's local date.
 * No server-only imports, so the client page and the server action can both use it.
 */
import type { WotdResponse } from "../types";

/** Local calendar date as YYYY-MM-DD for the given clock reading. */
export function localDateString(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function section(title: string, body: string): string | null {
  const text = body.trim();
  return text ? `## ${title}\n\n${text}` : null;
}

/**
 * The sections below the word and its translation. Each one starts with a `##`
 * heading, so the Markdown cards layout shows one card per section.
 */
export function wotdBody(result: WotdResponse): string {
  const synonyms = result.synonym_web.length
    ? result.synonym_web.map((item) => `- ${item}`).join("\n")
    : "_No synonyms returned._";
  return [
    section("Phonetic Guide", result.phonetic_and_audio_guide),
    section("How the Word Is Built", result.morphology_breakdown),
    section("Definition", result.primary_definition),
    section("Vibe Check", result.the_vibe_check),
    section("A Short History", result.historical_evolution),
    section("In a Sentence", result.modern_usage_sentence),
    `## Synonym Web\n\n${synonyms}`,
  ]
    .filter((part): part is string => part !== null)
    .join("\n\n");
}

/** The whole word as one Markdown document, for copy and download. */
export function wotdToMarkdown(result: WotdResponse): string {
  const header = [`# ${result.word}`];
  const translation = result.native_translation.trim();
  if (translation) header.push(`*${translation}*`);
  return `${header.join("\n\n")}\n\n${wotdBody(result)}\n`;
}
