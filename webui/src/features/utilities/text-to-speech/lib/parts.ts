// src/features/utilities/text-to-speech/lib/parts.ts
/**
 * Splits text into short passages for the browser voice. Chrome silently stops a long utterance
 * after about 15 seconds, so each passage is spoken on its own. Markdown marks are removed only
 * when the text looks like Markdown, so plain text such as "5 * 3" is read unchanged. Pure.
 */
import { stripMarkdown, toPassages } from "@/features/voice/lib/speech-text";

export const PART_CHARS = 200;

const MARKDOWN = /^\s{0,3}#{1,6}\s|\*\*[^*\n]+\*\*|^\s*```|\]\([^)\s]+\)|^\s*\|.*\|\s*$/m;

export function toSpeechParts(text: string): string[] {
  return toPassages(MARKDOWN.test(text) ? stripMarkdown(text) : text, PART_CHARS);
}
