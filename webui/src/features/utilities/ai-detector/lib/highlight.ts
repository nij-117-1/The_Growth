/**
 * Finds the flagged phrases inside the checked text, so they can be marked in place.
 *
 * The model's notes are free text ("repetitive transitions"), so most of them do not appear in
 * the text. A note is only marked when it, or a phrase quoted inside it, appears in the text word
 * for word (case and spacing ignored). Anything else stays in the list of patterns.
 */

export interface TextSegment {
  text: string;
  flagged: boolean;
}

/** Shorter fragments match too often ("the", "and"); longer ones are not quotes. */
const MIN_PHRASE = 3;
const MAX_PHRASE = 200;
const QUOTED = /["\u201C\u201D]([^"\u201C\u201D]+)["\u201C\u201D]/g;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** The phrases worth searching for in one note: quoted phrases if it has any, else the note. */
export function candidatePhrases(pattern: string): string[] {
  const quoted = [...pattern.matchAll(QUOTED)].map((match) => match[1].trim());
  const source = quoted.length > 0 ? quoted : [pattern.trim()];
  return source.filter((phrase) => phrase.length >= MIN_PHRASE && phrase.length <= MAX_PHRASE);
}

/** Splits the text into plain and flagged parts, in order. Overlapping matches are merged. */
export function markFlaggedText(text: string, patterns: string[]): TextSegment[] {
  const ranges: Array<[number, number]> = [];
  for (const pattern of patterns) {
    for (const phrase of candidatePhrases(pattern)) {
      const words = phrase.split(/\s+/).map(escapeRegExp);
      const search = new RegExp(words.join("\\s+"), "gi");
      for (const match of text.matchAll(search)) {
        const start = match.index ?? 0;
        ranges.push([start, start + match[0].length]);
      }
    }
  }

  ranges.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [];
  for (const [start, end] of ranges) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }

  const segments: TextSegment[] = [];
  let cursor = 0;
  for (const [start, end] of merged) {
    if (start > cursor) segments.push({ text: text.slice(cursor, start), flagged: false });
    segments.push({ text: text.slice(start, end), flagged: true });
    cursor = end;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), flagged: false });
  return segments;
}

/** How many separate flagged phrases were found in the text. */
export function countMarked(segments: TextSegment[]): number {
  return segments.filter((segment) => segment.flagged).length;
}
