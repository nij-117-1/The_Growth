/** Pure rules for the finished-cases record of one session. Stored result text is kept as it was written, so old sessions still count. */
import type { Outcome } from "./case";

export const CRACKED_PREFIX = "cracked";

/** The text saved for a finished Find the liar case, e.g. "cracked, fairly sure". */
export function findResultText(outcome: Outcome, sure: string): string {
  const what = outcome === "cracked" ? CRACKED_PREFIX : outcome === "liar-only" ? "right liar" : "wrong person";
  return `${what}, ${sure.toLowerCase()}`;
}

/** How many finished cases were fully cracked. Only Find the liar results start with "cracked". */
export function countCracked(past: readonly { result: string }[]): { cracked: number; total: number } {
  const cracked = past.filter((item) => item.result.startsWith(CRACKED_PREFIX)).length;
  return { cracked, total: past.length };
}
