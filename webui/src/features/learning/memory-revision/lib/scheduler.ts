// src/features/learning/memory-revision/lib/scheduler.ts
/**
 * Pure spaced-repetition scheduler (no I/O, no clock reads, no randomness).
 *
 * Algorithm: a simplified SM-2 with fixed early steps. Chosen over FSRS because it needs
 * only four numbers per card (interval, ease, repetitions, lapses), can be read and tested
 * by hand, and maps cleanly onto the app's existing Leitner "box" data without a migration.
 * FSRS needs fitted parameters and a per-card stability and difficulty history we do not have.
 *
 * Rules (interval = days until the next review):
 * - Again: a lapse. Ease -0.2, repetitions reset to 0, back in 10 minutes.
 * - First step (repetitions 0, a new or lapsed card): Hard 12 h, Good 1 day, Easy 4 days.
 * - Second step (repetitions 1): Hard 2 days, Good 3 days, Easy 5 days.
 * - Later steps: Hard interval x 1.2 (ease -0.15), Good interval x ease, Easy interval x ease x 1.3 (ease +0.15).
 *   Hard < Good < Easy is always kept, and every grade except Again grows the interval.
 * - Intervals are floored at 10 minutes and capped at 180 days. Ease stays between 1.3 and 3.0.
 * - An early review (before dueAt) with Hard, Good or Easy does not move the schedule,
 *   matching the question bank's early-practice rule. Again always counts.
 *
 * The caller passes `now`. A grade outside the four names throws a RangeError.
 */

export const GRADES = ["again", "hard", "good", "easy"] as const;
export type Grade = (typeof GRADES)[number];

export const MS_PER_DAY = 86_400_000;
export const MIN_INTERVAL_DAYS = 10 / 1440;
export const MAX_INTERVAL_DAYS = 180;
export const MIN_EASE = 1.3;
export const MAX_EASE = 3.0;
export const DEFAULT_EASE = 2.5;

export interface SchedulerState {
  /** Days until the next review at the time it was scheduled. Fractions are minutes or hours. */
  intervalDays: number;
  ease: number;
  /** Successful reviews in a row since the last lapse. */
  repetitions: number;
  lapses: number;
  /** ISO time the card is next due. */
  dueAt: string;
}

export interface ScheduleResult {
  state: SchedulerState;
  /** True when the review came before dueAt. */
  early: boolean;
  /** True when an early Hard, Good or Easy left the schedule as it was. */
  unchanged: boolean;
}

export function isGrade(value: unknown): value is Grade {
  return typeof value === "string" && (GRADES as readonly string[]).includes(value);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function finiteOr(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

/** Rounds to whole days from one day up, keeps shorter gaps as they are, then applies the bounds. */
function boundInterval(days: number): number {
  const bounded = clamp(days, MIN_INTERVAL_DAYS, MAX_INTERVAL_DAYS);
  return bounded >= 1 ? Math.round(bounded) : bounded;
}

/**
 * Cleans a stored scheduler state. Anything missing or out of range gets a safe value,
 * so a damaged record still schedules instead of throwing.
 */
export function normalizeSchedulerState(raw: unknown, fallbackDueAt: string): SchedulerState {
  const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const dueAt = typeof source.dueAt === "string" && Number.isFinite(Date.parse(source.dueAt)) ? source.dueAt : fallbackDueAt;
  return {
    intervalDays: clamp(finiteOr(source.intervalDays, 1), MIN_INTERVAL_DAYS, MAX_INTERVAL_DAYS),
    ease: clamp(finiteOr(source.ease, DEFAULT_EASE), MIN_EASE, MAX_EASE),
    repetitions: Math.max(0, Math.floor(finiteOr(source.repetitions, 0))),
    lapses: Math.max(0, Math.floor(finiteOr(source.lapses, 0))),
    dueAt,
  };
}

/** Next interval and ease for a grade that is not Again. */
function advance(state: SchedulerState, grade: Exclude<Grade, "again">): { intervalDays: number; ease: number; repetitions: number } {
  const { repetitions, intervalDays, ease } = state;
  if (repetitions === 0) {
    if (grade === "hard") return { intervalDays: 0.5, ease: clamp(ease - 0.15, MIN_EASE, MAX_EASE), repetitions: 0 };
    if (grade === "good") return { intervalDays: 1, ease, repetitions: 1 };
    return { intervalDays: 4, ease: clamp(ease + 0.15, MIN_EASE, MAX_EASE), repetitions: 1 };
  }
  if (repetitions === 1) {
    const days = grade === "hard" ? 2 : grade === "good" ? 3 : 5;
    const nextEase = clamp(ease + (grade === "hard" ? -0.15 : grade === "easy" ? 0.15 : 0), MIN_EASE, MAX_EASE);
    return { intervalDays: days, ease: nextEase, repetitions: 2 };
  }
  // Keep Hard < Good < Easy and make each one at least a day longer than the last interval.
  const base = Math.max(1, intervalDays);
  const hard = Math.max(Math.round(base * 1.2), Math.round(base) + 1);
  const good = Math.max(Math.round(base * ease), hard + 1);
  const easy = Math.max(Math.round(base * ease * 1.3), good + 1);
  if (grade === "hard") return { intervalDays: hard, ease: clamp(ease - 0.15, MIN_EASE, MAX_EASE), repetitions: repetitions + 1 };
  if (grade === "good") return { intervalDays: good, ease, repetitions: repetitions + 1 };
  return { intervalDays: easy, ease: clamp(ease + 0.15, MIN_EASE, MAX_EASE), repetitions: repetitions + 1 };
}

/** The next state after one review. Deterministic: the same inputs always give the same result. */
export function schedule(rawState: SchedulerState, grade: Grade, now: Date): ScheduleResult {
  if (!isGrade(grade)) throw new RangeError(`Unknown grade: ${String(grade)}`);
  const nowMs = now.getTime();
  if (!Number.isFinite(nowMs)) throw new RangeError("Invalid review time");

  const state = normalizeSchedulerState(rawState, now.toISOString());
  const early = Date.parse(state.dueAt) > nowMs;
  if (early && grade !== "again") return { state, early: true, unchanged: true };

  let next: { intervalDays: number; ease: number; repetitions: number };
  let lapses = state.lapses;
  if (grade === "again") {
    next = { intervalDays: MIN_INTERVAL_DAYS, ease: clamp(state.ease - 0.2, MIN_EASE, MAX_EASE), repetitions: 0 };
    lapses += 1;
  } else {
    next = advance(state, grade);
  }
  const intervalDays = boundInterval(next.intervalDays);
  return {
    state: {
      intervalDays,
      ease: Math.round(next.ease * 100) / 100,
      repetitions: next.repetitions,
      lapses,
      dueAt: new Date(nowMs + intervalDays * MS_PER_DAY).toISOString(),
    },
    early,
    unchanged: false,
  };
}

/** What each grade would do now, for the button labels. */
export function previewIntervals(state: SchedulerState, now: Date): Record<Grade, ScheduleResult> {
  return {
    again: schedule(state, "again", now),
    hard: schedule(state, "hard", now),
    good: schedule(state, "good", now),
    easy: schedule(state, "easy", now),
  };
}

/** A short label for a gap: "10 min", "12 h", "1 day", "3 days", "2 mo". */
export function formatInterval(days: number): string {
  if (!Number.isFinite(days) || days <= 0) return "now";
  const minutes = Math.round(days * 1440);
  if (minutes < 60) return `${Math.max(1, minutes)} min`;
  if (minutes < 1440) return `${Math.round(minutes / 60)} h`;
  const whole = Math.round(days);
  if (whole < 60) return `${whole} ${whole === 1 ? "day" : "days"}`;
  return `${Math.round(whole / 30)} mo`;
}
