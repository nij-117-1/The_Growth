// src/features/linguistic/word-of-the-day/lib/format.ts
/**
 * Pure helpers for the Word of the Day: the parts shown in the result, the text used for copy and download, and the learner's local date.
 * No server-only imports, so the client page and the server action can both use it.
 */
import type { WotdResponse } from "../types";

/** Local calendar date as YYYY-MM-DD for the given clock reading. */
export function localDateString(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** The example sentence and its translation. Words saved before the split have one combined string. */
export function exampleOf(result: WotdResponse): { sentence: string; translation: string } {
  const sentence = result.example_sentence?.trim();
  return sentence
    ? { sentence, translation: result.example_translation?.trim() ?? "" }
    : { sentence: result.modern_usage_sentence.trim(), translation: "" };
}

/** The deeper material, shown collapsed. Empty parts are left out. */
export function wotdDetails(result: WotdResponse): { title: string; body: string }[] {
  return [
    { title: "When to use it", body: result.the_vibe_check },
    { title: "How the word is built", body: result.morphology_breakdown },
    { title: "A short history", body: result.historical_evolution },
    { title: "Related words", body: result.synonym_web.map((item) => `- ${item}`).join("\n") },
  ]
    .map((part) => ({ ...part, body: part.body.trim() }))
    .filter((part) => part.body);
}

/** The whole word as one Markdown document, for copy and download. */
export function wotdToMarkdown(result: WotdResponse): string {
  const example = exampleOf(result);
  const meta = [result.target_language, result.date].filter(Boolean).join(" · ");
  const head = [
    `# ${result.word}`,
    [result.reading?.trim(), result.native_translation.trim()].filter(Boolean).join(" · "),
    meta ? `_${meta} · AI-generated_` : "",
  ];
  const parts = [
    { title: "Meaning", body: result.primary_definition.trim() },
    { title: "Pronunciation", body: result.phonetic_and_audio_guide.trim() },
    { title: "Example", body: [example.sentence, example.translation].filter(Boolean).join("\n\n") },
    ...wotdDetails(result),
  ]
    .filter((part) => part.body)
    .map((part) => `## ${part.title}\n\n${part.body}`);
  return `${[...head, ...parts].filter(Boolean).join("\n\n")}\n`;
}
