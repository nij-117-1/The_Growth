/** Progress through the fixed letter groups: which groups are checked, and what was missed. Pure. */

/** A group counts as learned at this share of right answers in one round. */
export const PASS_SHARE = 0.8;

export interface Answer {
  char: string;
  ok: boolean;
}

export interface RoundSummary {
  right: number;
  total: number;
  /** Letters answered wrong this round, each listed once. */
  missed: string[];
}

export interface GroupProgress extends RoundSummary {
  /** Stays true once any round reached the pass share. */
  passed: boolean;
}

/** Keyed by group title. */
export type SetProgress = Record<string, GroupProgress>;

/** Splits a round's answers by group. Letters that belong to no group are ignored. */
export function summariseRound(answers: readonly Answer[], groupOf: (char: string) => string | undefined): Record<string, RoundSummary> {
  const out: Record<string, RoundSummary> = {};
  for (const { char, ok } of answers) {
    const title = groupOf(char);
    if (title === undefined) continue;
    const entry = out[title] ?? { right: 0, total: 0, missed: [] };
    entry.total += 1;
    if (ok) entry.right += 1;
    else if (!entry.missed.includes(char)) entry.missed.push(char);
    out[title] = entry;
  }
  return out;
}

export function reachedPass(round: RoundSummary): boolean {
  return round.total > 0 && round.right / round.total >= PASS_SHARE;
}

/** The latest round replaces the numbers; a group, once passed, stays passed. */
export function mergeRound(previous: GroupProgress | undefined, round: RoundSummary): GroupProgress {
  return { right: round.right, total: round.total, missed: [...round.missed], passed: Boolean(previous?.passed) || reachedPass(round) };
}

export function learnedCount(titles: readonly string[], progress: SetProgress): number {
  return titles.filter((title) => progress[title]?.passed === true).length;
}

/** Index of the first group not yet learned, or null when all are learned. */
export function nextGroup(titles: readonly string[], progress: SetProgress): number | null {
  const index = titles.findIndex((title) => progress[title]?.passed !== true);
  return index === -1 ? null : index;
}
