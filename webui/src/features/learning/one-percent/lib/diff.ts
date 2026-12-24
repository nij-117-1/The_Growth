// src/features/learning/one-percent/lib/diff.ts
/**
 * Pure word-level diff for plan sections. Text is split into words and spaces, the longest
 * common run is found, and each piece is marked kept, removed, or added. A very long pair
 * falls back to one removed block and one added block, so the browser never builds a huge
 * table. No storage and no clock, so it can be tested in plain Node.
 */

export type DiffKind = "same" | "removed" | "added";

export interface DiffPiece {
  kind: DiffKind;
  text: string;
}

/** Largest word-by-word table computed. Above this the diff is shown as one whole replacement. */
export const MAX_DIFF_CELLS = 1_000_000;

/** Share of changed text above which the UI warns that the section was largely rewritten. */
export const LARGE_CHANGE_RATIO = 0.6;

/** Words and runs of whitespace, in order, so joining the tokens gives back the text. */
export function tokenize(text: string): string[] {
  return text.match(/\s+|[^\s]+/g) ?? [];
}

/** Merges neighbouring pieces of the same kind and drops empty ones. */
function coalesce(pieces: DiffPiece[]): DiffPiece[] {
  const out: DiffPiece[] = [];
  for (const piece of pieces) {
    if (!piece.text) continue;
    const last = out[out.length - 1];
    if (last && last.kind === piece.kind) last.text += piece.text;
    else out.push({ ...piece });
  }
  return out;
}

export function diffWords(before: string, after: string): DiffPiece[] {
  const a = tokenize(before);
  const b = tokenize(after);

  if ((a.length + 1) * (b.length + 1) > MAX_DIFF_CELLS) {
    return coalesce([
      { kind: "removed", text: before },
      { kind: "added", text: after },
    ]);
  }

  // table[i][j] = length of the longest common run of a[i..] and b[j..].
  const width = b.length + 1;
  const table = new Uint32Array((a.length + 1) * width);
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i * width + j] =
        a[i] === b[j]
          ? table[(i + 1) * width + j + 1] + 1
          : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
    }
  }

  const pieces: DiffPiece[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      pieces.push({ kind: "same", text: a[i] });
      i++;
      j++;
    } else if (table[(i + 1) * width + j] >= table[i * width + j + 1]) {
      pieces.push({ kind: "removed", text: a[i] });
      i++;
    } else {
      pieces.push({ kind: "added", text: b[j] });
      j++;
    }
  }
  while (i < a.length) pieces.push({ kind: "removed", text: a[i++] });
  while (j < b.length) pieces.push({ kind: "added", text: b[j++] });

  return coalesce(pieces);
}

/**
 * Share of non-space text that was removed or added, from 0 (identical) to 1 (fully rewritten).
 */
export function changeRatio(pieces: DiffPiece[]): number {
  let changed = 0;
  let total = 0;
  for (const piece of pieces) {
    const size = piece.text.replace(/\s/g, "").length;
    total += size;
    if (piece.kind !== "same") changed += size;
  }
  return total === 0 ? 0 : changed / total;
}
