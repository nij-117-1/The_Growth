// src/features/practice/debate/lib/constants.ts
/** Storage keys and ids shared by the page and the server-side record. Safe to import on both sides. */

export const STORAGE_KEY = "practice.debate.form.v1";
export const SESSION_KEY = "practice.debate.session.v2";
/** Verdicts of replaced or cleared debates, stored beside the session. */
export const PAST_KEY = "practice.debate.past.v1";
/** Keep this id: saved debate sessions are stored under it. */
export const DEBATE_TOOL_ID = "practice.debate";

/** Random id for a statement. Falls back when crypto.randomUUID is missing (non-secure pages). */
export function newId(): string {
  const uuid = globalThis.crypto?.randomUUID?.();
  return uuid ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
