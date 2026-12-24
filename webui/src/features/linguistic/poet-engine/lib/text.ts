/**
 * Pure text helpers for Poet Engine results.
 */
import type { ConceptOutcome } from "../types";

/** Removes stray Markdown marks from text shown in plain nodes. Line breaks are kept. */
export function plain(text: string): string {
  return text
    .replace(/^\s*```.*$/gm, "")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/(\*\*|__)(.+?)\1/g, "$2")
    .trim();
}

/** Markdown for Copy and Download. Poem line breaks are kept with trailing backslashes. */
export function outcomeToMarkdown(result: ConceptOutcome, fallbackWord = ""): string {
  const lines = (text: string) => plain(text).split("\n").map((line) => line.trim()).join("\\\n").replace(/\\\n\\\n/g, "\n\n");
  const word = plain(result.word) || fallbackWord;
  const parts = [
    `# ${word || "Poet Engine"}`,
    result.pronunciation && `*${plain(result.pronunciation)}*`,
    plain(result.meaning),
    result.original_poetry && `## Poem\n\n${lines(result.original_poetry)}`,
    result.poem_romanized && lines(result.poem_romanized),
    result.soulful_translation && `## Translation\n\n${lines(result.soulful_translation)}`,
    result.etymological_soul && `## Origin\n\n${result.etymological_soul.trim()}`,
    result.philosophical_reflection && `## Reflection\n\n${result.philosophical_reflection.trim()}`,
    result.visual_metaphor && `## Picture it\n\n${result.visual_metaphor.trim()}`,
    "_AI-generated. Check the origin in a dictionary before relying on it._",
  ];
  return parts.filter(Boolean).join("\n\n") + "\n";
}
