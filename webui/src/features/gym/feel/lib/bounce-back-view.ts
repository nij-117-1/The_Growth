/** Pure view rules for the bounce-back page: which open entry is the next step, what a save still needs, and progress. */

export type Tracked = { triedAt: string | null };

/** Splits entries into the ones still to try and the ones already tried. Stored order is kept. */
export function splitByTried<T extends Tracked>(list: readonly T[]): { open: T[]; done: T[] } {
  return {
    open: list.filter((item) => !item.triedAt),
    done: list.filter((item) => Boolean(item.triedAt)),
  };
}

/** The list is stored newest first, so the first open entry is the one to show at the top. */
export function nextStepOf<T extends Tracked>(open: readonly T[]): T | undefined {
  return open[0];
}

/** How many entries have been tried out of all of them. */
export function progressOf(list: readonly Tracked[]): { tried: number; total: number } {
  return { tried: list.filter((item) => Boolean(item.triedAt)).length, total: list.length };
}

/** Names the required answers that are still blank, in the order they appear on the form. */
export function missingForSave(form: { happened: string; next: string }): string[] {
  const missing: string[] = [];
  if (!form.happened.trim()) missing.push("what happened");
  if (!form.next.trim()) missing.push("one small thing to try next");
  return missing;
}
