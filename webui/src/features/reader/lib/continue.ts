/**
 * Pure helpers for the library's "Continue reading" card. Client-safe, no I/O.
 */
import type { DocMeta } from "../types";

/** How far through a document the reading position is, 0 to 100. Unknown or unopened documents are 0. */
export function readPercent(doc: Pick<DocMeta, "page" | "pages" | "openedAt">): number {
  if (!doc.openedAt || !doc.pages || doc.pages < 1) return 0;
  return Math.min(100, Math.max(0, Math.round((doc.page / doc.pages) * 100)));
}

/**
 * The document to continue: the most recently opened one. The list is already sorted by
 * last opened, so this is the first document that has been opened at all. Null when nothing was opened.
 */
export function pickContinue<T extends Pick<DocMeta, "openedAt">>(docs: readonly T[]): T | null {
  let best: T | null = null;
  for (const doc of docs) {
    if (doc.openedAt === null || doc.openedAt === undefined) continue;
    if (!best || (doc.openedAt as number) > (best.openedAt as number)) best = doc;
  }
  return best;
}
