/**
 * Per-concept progress: the level, a short run of right or wrong answers, and the times of right
 * answers. Pure. Two right in a row raise the level; two wrong in a row lower it.
 */
import { LEVEL_COUNT } from "./concept";

export interface ConceptProgress {
  level: number;
  /** Positive: right answers in a row. Negative: wrong answers in a row. Kept between -2 and 2. */
  run: number;
  right: number;
  answered: number;
  /** Times in ms of the last right answers. */
  times: number[];
}

export type CoachProgress = Record<string, ConceptProgress>;

export interface Result {
  conceptId: string;
  level: number;
  correct: boolean;
  ms: number | null;
}

const TIME_HISTORY = 10;
const clamp = (n: unknown, min: number, max: number) => (typeof n === "number" && Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : min);
export const emptyProgress = (): ConceptProgress => ({ level: 1, run: 0, right: 0, answered: 0, times: [] });

export function normalizeProgress(value: unknown): CoachProgress {
  const out: CoachProgress = {};
  if (!value || typeof value !== "object") return out;
  for (const [id, raw] of Object.entries(value as Record<string, Partial<ConceptProgress>>)) {
    if (!/^[a-z0-9-]{4,40}$/.test(id) || !raw || typeof raw !== "object") continue;
    out[id] = {
      level: clamp(raw.level, 1, LEVEL_COUNT),
      run: clamp(raw.run, -2, 2),
      right: clamp(raw.right, 0, 1e9),
      answered: clamp(raw.answered, 0, 1e9),
      times: Array.isArray(raw.times) ? raw.times.filter((t): t is number => typeof t === "number" && t > 0 && t < 600_000).slice(-TIME_HISTORY) : [],
    };
  }
  return out;
}

/** Applies answers in order. A result that was not counted (hinted practice) is left out by the caller. */
export function applyResults(progress: CoachProgress, results: readonly Result[]): CoachProgress {
  const next: CoachProgress = { ...progress };
  for (const { conceptId, correct, ms } of results) {
    const old = next[conceptId] ?? emptyProgress();
    let run = correct ? Math.max(old.run, 0) + 1 : Math.min(old.run, 0) - 1;
    let level = old.level;
    if (run >= 2) {
      level = Math.min(LEVEL_COUNT, level + 1);
      run = 0;
    } else if (run <= -2) {
      level = Math.max(1, level - 1);
      run = 0;
    }
    next[conceptId] = {
      level,
      run,
      right: old.right + (correct ? 1 : 0),
      answered: old.answered + 1,
      times: correct && ms !== null ? [...old.times, Math.round(ms)].slice(-TIME_HISTORY) : old.times,
    };
  }
  return next;
}

export const accuracy = (p: ConceptProgress | undefined) => (p && p.answered ? p.right / p.answered : null);

export function medianMs(times: readonly number[]): number | null {
  if (!times.length) return null;
  const sorted = [...times].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Which concepts a smart test draws from, weakest first. Concepts never tried come first, then
 * the lowest accuracy, then the lowest level. Half of the questions go to the weakest few; the rest
 * spread across all of them.
 */
export function smartTestPlan(ids: readonly string[], progress: CoachProgress, count: number): string[] {
  if (!ids.length) return [];
  const score = (id: string) => {
    const p = progress[id];
    if (!p || p.answered === 0) return -1;
    return (accuracy(p) ?? 0) * 10 + p.level;
  };
  const ranked = [...ids].sort((a, b) => score(a) - score(b));
  const weakCount = Math.min(ranked.length, Math.max(1, Math.ceil(ranked.length / 2)));
  const weak = ranked.slice(0, weakCount);
  const plan: string[] = [];
  for (let i = 0; plan.length < count; i++) {
    plan.push(i < Math.ceil(count / 2) ? weak[i % weak.length] : ranked[i % ranked.length]);
  }
  return plan.slice(0, count);
}
