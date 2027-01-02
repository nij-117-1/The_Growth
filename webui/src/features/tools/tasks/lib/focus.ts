// src/features/tools/tasks/lib/focus.ts
/**
 * The focus timer as pure state changes. The component supplies the clock (Date.now()) to each
 * change, so the rules can be tested without a browser or real waiting. Client-safe.
 */

export const FOCUS_PRESETS_MINUTES = [15, 25, 50] as const;
/** Limits for a length the user types. Whole minutes only. */
export const FOCUS_MIN_MINUTES = 1;
export const FOCUS_MAX_MINUTES = 180;

export type FocusStatus = "idle" | "running" | "paused" | "done";

export interface FocusState {
  status: FocusStatus;
  durationMs: number;
  /** Time left, kept while paused and updated on each tick. */
  remainingMs: number;
  /** Clock time (ms) when the running session ends. Null unless running. */
  endsAt: number | null;
  /** Sessions finished since the page was opened. */
  finished: number;
}

export function initialFocus(minutes: number = 25): FocusState {
  const durationMs = minutes * 60_000;
  return { status: "idle", durationMs, remainingMs: durationMs, endsAt: null, finished: 0 };
}

/** Starts a new session, or resumes a paused one, from the time that is left. */
export function startFocus(state: FocusState, now: number): FocusState {
  if (state.status === "running") return state;
  const remaining = state.status === "idle" || state.status === "done" ? state.durationMs : state.remainingMs;
  return { ...state, status: "running", remainingMs: remaining, endsAt: now + remaining };
}

export function pauseFocus(state: FocusState, now: number): FocusState {
  if (state.status !== "running" || state.endsAt === null) return state;
  return { ...state, status: "paused", remainingMs: Math.max(0, state.endsAt - now), endsAt: null };
}

/** Called on each tick. When the time runs out, the session is finished and counted once. */
export function tickFocus(state: FocusState, now: number): FocusState {
  if (state.status !== "running" || state.endsAt === null) return state;
  if (now < state.endsAt) return { ...state, remainingMs: state.endsAt - now };
  return { ...state, status: "done", remainingMs: 0, endsAt: null, finished: state.finished + 1 };
}

/** Back to a full session at the current length. Leaves the count of finished sessions alone. */
export function resetFocus(state: FocusState): FocusState {
  return { ...state, status: "idle", remainingMs: state.durationMs, endsAt: null };
}

export function setFocusLength(state: FocusState, minutes: number): FocusState {
  return { ...initialFocus(minutes), finished: state.finished };
}

/** Reads a typed length in minutes. Null until the text is a whole number in range. */
export function parseCustomMinutes(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return value >= FOCUS_MIN_MINUTES && value <= FOCUS_MAX_MINUTES ? value : null;
}

/** mm:ss for the time left. Rounds up, so the last second still shows 00:01. */
export function formatRemaining(ms: number): string {
  const seconds = Math.ceil(Math.max(0, ms) / 1000);
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}
