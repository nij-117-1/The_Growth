/** Pure rules for the short record on the Feel front page, built from what is already saved. No I/O. */
import { ACTIONS, whatHelps, type Inner } from "./calm";
import type { CheckIn } from "../types";

export interface FeelRecord {
  /** Check-ins saved in total. */
  checkIns: number;
  /** The newest check-in, or null when there are none. */
  last: CheckIn | null;
  /** The calm action that helped most often so far (at least one "better"), or null. */
  help: { title: string; better: number; tried: number } | null;
}

export function feelRecord(checkIns: CheckIn[], inner: Pick<Inner, "moments">): FeelRecord {
  const newest = [...checkIns].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;
  const best = whatHelps(inner.moments).find((item) => item.better > 0);
  return {
    checkIns: checkIns.length,
    last: newest,
    help: best ? { title: ACTIONS[best.action].title, better: best.better, tried: best.tried } : null,
  };
}
