/** What to suggest next and what to show of recent rounds. Pure. */
import type { PracticeEntry } from "../../practice/lib/log";
import type { Activity } from "./exercises";
import type { Standing } from "./levels";

export interface RecentRound {
  correct: number;
  total: number;
}

/**
 * The drill to suggest: the first one in `candidates` never tried, otherwise the one whose last round
 * scored lowest (ties go to the earlier one). `exclude` is left out, for example the drill just finished.
 */
export function suggestDrill<T extends Activity>(standing: Record<Activity, Standing>, candidates: readonly T[], exclude?: Activity): T {
  const pool = candidates.filter((a) => a !== exclude);
  if (pool.length === 0) return candidates[0];
  const untried = pool.find((a) => standing[a].last === null);
  if (untried) return untried;
  let best = pool[0];
  let bestShare = Infinity;
  for (const a of pool) {
    const last = standing[a].last;
    const share = last && last.total > 0 ? last.correct / last.total : 1;
    if (share < bestShare) {
      best = a;
      bestShare = share;
    }
  }
  return best;
}

/** The newest rounds of one drill, newest first. The log is oldest first. */
export function recentRounds(log: readonly PracticeEntry[], activity: Activity, limit = 5): RecentRound[] {
  return log
    .filter((entry) => entry.kind === "memory" && entry.activity === activity)
    .slice(-limit)
    .reverse()
    .map(({ correct, total }) => ({ correct, total }));
}
