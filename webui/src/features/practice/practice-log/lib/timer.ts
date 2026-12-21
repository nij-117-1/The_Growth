// src/features/practice/practice-log/lib/timer.ts
/**
 * Pure timer state machine. It never reads the clock: every function takes `now` (milliseconds,
 * for example Date.now()). Elapsed time is computed from timestamps, never from tick counts, so a
 * throttled or sleeping tab shows the right time as soon as it wakes.
 *
 * A timer is a list of segments: work, rest, work, ... ending with work (no rest after the last
 * round). A plain countdown is one round with no rest.
 */

export interface TimerConfig {
  rounds: number;
  workSec: number;
  restSec: number;
}

export type TimerStatus = "idle" | "running" | "paused" | "finished";
export type TimerPhase = "work" | "rest";

export interface TimerState {
  config: TimerConfig;
  status: TimerStatus;
  /** Active time banked before the current run started, in ms. */
  bankedMs: number;
  /** When the current run started (ms timestamp). Null unless running. */
  runStartedAt: number | null;
}

export interface TimerView {
  status: TimerStatus;
  phase: TimerPhase;
  /** 1-based round number, and the total. */
  round: number;
  rounds: number;
  /** Index into segments(config); changes whenever a phase starts. */
  segmentIndex: number;
  segmentRemainingMs: number;
  segmentTotalMs: number;
  totalRemainingMs: number;
  totalMs: number;
  elapsedMs: number;
}

export const LIMITS = { maxRounds: 99, maxWorkSec: 3 * 3600, maxRestSec: 30 * 60 } as const;

export interface TimerPreset {
  id: string;
  label: string;
  config: TimerConfig;
}

export const TIMER_PRESETS: readonly TimerPreset[] = [
  { id: "cd-5", label: "5 min", config: { rounds: 1, workSec: 300, restSec: 0 } },
  { id: "cd-10", label: "10 min", config: { rounds: 1, workSec: 600, restSec: 0 } },
  { id: "cd-20", label: "20 min", config: { rounds: 1, workSec: 1200, restSec: 0 } },
  { id: "cd-30", label: "30 min", config: { rounds: 1, workSec: 1800, restSec: 0 } },
  { id: "cd-45", label: "45 min", config: { rounds: 1, workSec: 2700, restSec: 0 } },
  { id: "int-3x3", label: "3 × 3 min, 60 s rest", config: { rounds: 3, workSec: 180, restSec: 60 } },
  { id: "int-5x3", label: "5 × 3 min, 60 s rest", config: { rounds: 5, workSec: 180, restSec: 60 } },
  { id: "int-8x2", label: "8 × 2 min, 30 s rest", config: { rounds: 8, workSec: 120, restSec: 30 } },
];

/** Clamps a config to whole, sane numbers. */
export function sanitizeConfig(config: TimerConfig): TimerConfig {
  const whole = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(Number.isFinite(n) ? n : min)));
  const rounds = whole(config.rounds, 1, LIMITS.maxRounds);
  return {
    rounds,
    workSec: whole(config.workSec, 1, LIMITS.maxWorkSec),
    restSec: rounds > 1 ? whole(config.restSec, 0, LIMITS.maxRestSec) : 0,
  };
}

export interface Segment {
  phase: TimerPhase;
  round: number;
  durationMs: number;
}

export function segments(config: TimerConfig): Segment[] {
  const c = sanitizeConfig(config);
  const out: Segment[] = [];
  for (let round = 1; round <= c.rounds; round++) {
    out.push({ phase: "work", round, durationMs: c.workSec * 1000 });
    if (round < c.rounds && c.restSec > 0) out.push({ phase: "rest", round, durationMs: c.restSec * 1000 });
  }
  return out;
}

export function totalDurationMs(config: TimerConfig): number {
  return segments(config).reduce((sum, s) => sum + s.durationMs, 0);
}

export function createTimer(config: TimerConfig): TimerState {
  return { config: sanitizeConfig(config), status: "idle", bankedMs: 0, runStartedAt: null };
}

export function elapsedAt(state: TimerState, now: number): number {
  const live = state.status === "running" && state.runStartedAt !== null ? Math.max(0, now - state.runStartedAt) : 0;
  return Math.min(totalDurationMs(state.config), state.bankedMs + live);
}

/** Starts an idle timer, or resumes a paused one. Does nothing when running or finished. */
export function startTimer(state: TimerState, now: number): TimerState {
  if (state.status === "running" || state.status === "finished") return state;
  return { ...state, status: "running", runStartedAt: now };
}

export function pauseTimer(state: TimerState, now: number): TimerState {
  if (state.status !== "running") return state;
  return { ...state, status: "paused", bankedMs: elapsedAt(state, now), runStartedAt: null };
}

export function resetTimer(state: TimerState): TimerState {
  return createTimer(state.config);
}

/** Moves a running timer to "finished" once its time is up. Call it on every tick. */
export function settleTimer(state: TimerState, now: number): TimerState {
  if (state.status !== "running") return state;
  const total = totalDurationMs(state.config);
  const elapsed = elapsedAt(state, now);
  if (elapsed < total) return state;
  return { ...state, status: "finished", bankedMs: total, runStartedAt: null };
}

export function viewTimer(state: TimerState, now: number): TimerView {
  const segs = segments(state.config);
  const totalMs = segs.reduce((sum, s) => sum + s.durationMs, 0);
  const elapsedMs = state.status === "finished" ? totalMs : elapsedAt(state, now);
  let status = state.status;
  if (status === "running" && elapsedMs >= totalMs) status = "finished";

  let start = 0;
  let index = 0;
  for (; index < segs.length; index++) {
    if (elapsedMs < start + segs[index].durationMs) break;
    start += segs[index].durationMs;
  }
  const finished = index >= segs.length;
  const segmentIndex = finished ? segs.length - 1 : index;
  const seg = segs[segmentIndex];
  const into = finished ? seg.durationMs : elapsedMs - start;
  return {
    status,
    phase: seg.phase,
    round: seg.round,
    rounds: sanitizeConfig(state.config).rounds,
    segmentIndex,
    segmentRemainingMs: seg.durationMs - into,
    segmentTotalMs: seg.durationMs,
    totalRemainingMs: totalMs - elapsedMs,
    totalMs,
    elapsedMs,
  };
}

/** Whole seconds to show for a remaining time: rounds up, so "0:01" shows until time is truly up. */
export function displaySeconds(remainingMs: number): number {
  return Math.max(0, Math.ceil(remainingMs / 1000));
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  return `${h > 0 ? `${h}:` : ""}${mm}:${String(sec).padStart(2, "0")}`;
}

/** Plain-language description, for example "3 rounds × 3 min, 60 s rest". */
export function describeConfig(config: TimerConfig): string {
  const c = sanitizeConfig(config);
  const work = c.workSec % 60 === 0 ? `${c.workSec / 60} min` : `${formatClock(c.workSec)} min`;
  if (c.rounds === 1) return `${work} countdown`;
  return `${c.rounds} rounds × ${work}${c.restSec > 0 ? `, ${c.restSec} s rest` : ""}`;
}

/** Minutes to prefill into the log form: elapsed time rounded to the nearest minute, at least 1. */
export function minutesForLog(elapsedMs: number): number {
  return Math.min(600, Math.max(1, Math.round(elapsedMs / 60000)));
}
