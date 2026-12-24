// src/features/linguistic/rewriter/lib/diff.ts
/**
 * Word-level comparison of two texts (pure, no React). Scripts written without spaces are
 * compared character by character.
 */

export interface DiffSegment {
  type: "same" | "added" | "removed";
  text: string;
}

const UNSPACED = "\\p{sc=Han}\\p{sc=Hiragana}\\p{sc=Katakana}\\p{sc=Thai}";
const TOKEN = new RegExp(`[${UNSPACED}]\\s*|[^\\s${UNSPACED}]+\\s*|\\s+`, "gu");
/** Largest comparison table. Above this the changes are not marked. */
const MAX_CELLS = 12_000_000;

function tokenize(text: string): string[] {
  return text.match(TOKEN) ?? [];
}

export function countWords(text: string): number {
  return tokenize(text).filter((token) => token.trim()).length;
}

/** Segments in reading order, or null when the texts are too long to compare. */
export function diffWords(before: string, after: string): DiffSegment[] | null {
  const a = tokenize(before);
  const b = tokenize(after);
  const rows = a.length + 1;
  const cols = b.length + 1;
  if (rows * cols > MAX_CELLS) return null;

  const same = (i: number, j: number) => a[i].trim() === b[j].trim();
  // table[i][j]: longest common subsequence of a[i..] and b[j..]. Token counts stay under 65535.
  const table = new Uint16Array(rows * cols);
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i * cols + j] = same(i, j)
        ? table[(i + 1) * cols + j + 1] + 1
        : Math.max(table[(i + 1) * cols + j], table[i * cols + j + 1]);
    }
  }

  const segments: DiffSegment[] = [];
  let removed = "";
  let added = "";
  const flush = () => {
    // Keep a space between the old and new words when one of them ended the text.
    if (removed) segments.push({ type: "removed", text: added && !/\s$/.test(removed) ? `${removed} ` : removed });
    if (added) segments.push({ type: "added", text: added });
    removed = "";
    added = "";
  };
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && same(i, j)) {
      flush();
      const last = segments[segments.length - 1];
      if (last?.type === "same") last.text += b[j];
      else segments.push({ type: "same", text: b[j] });
      i++;
      j++;
    } else if (j >= b.length || (i < a.length && table[(i + 1) * cols + j] >= table[i * cols + j + 1])) {
      removed += a[i++];
    } else {
      added += b[j++];
    }
  }
  flush();
  return segments;
}
