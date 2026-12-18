// src/features/voice/lib/speech-text.ts
/**
 * Prepares text for reading aloud. Strips Markdown syntax that sounds wrong when spoken (asterisks,
 * link targets, table pipes, code fences) and splits long text into passages the speech endpoint
 * accepts (it takes up to 5000 characters per request).
 */

const PASSAGE_LIMIT = 3500;

export function stripMarkdown(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\$\$[\s\S]*?\$\$/g, " ")
    .replace(/\$([^$\n]+)\$/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\|?[\s:|-]+\|[\s:|-]*$/gm, "")
    .replace(/\|/g, ", ")
    .replace(/(\*\*|__|\*|_|~~)/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

/** Splits text into passages under the limit, breaking at sentence or line ends where possible. */
export function toPassages(text: string, limit = PASSAGE_LIMIT): string[] {
  const sentences = text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
  const passages: string[] = [];
  let current = "";

  for (const sentence of sentences) {
    // A single sentence longer than the limit is cut at spaces.
    const pieces = sentence.length > limit ? hardSplit(sentence, limit) : [sentence];
    for (const piece of pieces) {
      if (current && current.length + piece.length + 1 > limit) {
        passages.push(current);
        current = piece;
      } else {
        current = current ? `${current} ${piece}` : piece;
      }
    }
  }
  if (current) passages.push(current);
  return passages;
}

function hardSplit(text: string, limit: number): string[] {
  const parts: string[] = [];
  let rest = text;
  while (rest.length > limit) {
    const cut = rest.lastIndexOf(" ", limit);
    const at = cut > 0 ? cut : limit;
    parts.push(rest.slice(0, at));
    rest = rest.slice(at).trim();
  }
  if (rest) parts.push(rest);
  return parts;
}
