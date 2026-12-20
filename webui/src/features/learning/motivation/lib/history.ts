// src/features/learning/motivation/lib/history.ts
/**
 * Pure helpers for the Quote and Reflect history lists. The list keeps the newest
 * MAX_UNSTARRED results that are not favourites. Favourites (starred) are never
 * removed by that cap. Stored data is re-validated on read, so a damaged entry is
 * dropped instead of breaking the page.
 */
import type { ZodType } from "zod";
import type { MotivationResponse, ReflectionResponse } from "../types";

export const MAX_UNSTARRED = 20;

export interface HistoryEntry<T> {
  id: string;
  /** ISO timestamp of when the result was generated. */
  savedAt: string;
  starred: boolean;
  result: T;
}

export type ClearMode = "unstarred" | "all";

/** Validates stored history. Unknown or invalid items are skipped. */
export function parseHistory<T>(raw: unknown, resultSchema: ZodType<T>): HistoryEntry<T>[] {
  if (!Array.isArray(raw)) return [];
  const entries: HistoryEntry<T>[] = [];
  for (const item of raw) {
    if (typeof item !== "object" || item === null) continue;
    const candidate = item as Record<string, unknown>;
    if (typeof candidate.id !== "string" || typeof candidate.savedAt !== "string") continue;
    const parsed = resultSchema.safeParse(candidate.result);
    if (!parsed.success) continue;
    entries.push({
      id: candidate.id,
      savedAt: candidate.savedAt,
      starred: candidate.starred === true,
      result: parsed.data,
    });
  }
  return entries;
}

/** Adds a new entry at the top, then drops the oldest unstarred entries beyond the cap. */
export function addToHistory<T>(entries: HistoryEntry<T>[], entry: HistoryEntry<T>): HistoryEntry<T>[] {
  let unstarred = 0;
  return [entry, ...entries].filter((item) => {
    if (item.starred) return true;
    unstarred += 1;
    return unstarred <= MAX_UNSTARRED;
  });
}

export function toggleStar<T>(entries: HistoryEntry<T>[], id: string): HistoryEntry<T>[] {
  return entries.map((entry) => (entry.id === id ? { ...entry, starred: !entry.starred } : entry));
}

/** "unstarred" keeps favourites. "all" empties the list. */
export function clearHistory<T>(entries: HistoryEntry<T>[], mode: ClearMode): HistoryEntry<T>[] {
  return mode === "all" ? [] : entries.filter((entry) => entry.starred);
}

export function newHistoryId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function truncate(text: string, max = 90): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

/** One-line label for a saved quote. */
export function summariseQuote(result: MotivationResponse): string {
  if (result.quote.trim()) return `“${truncate(result.quote)}”`;
  return result.actionable_insight.trim() ? truncate(result.actionable_insight) : "Motivational quote";
}

/** One-line label for a saved reflection: the first prompt, else the perspective shift. */
export function summariseReflection(result: ReflectionResponse): string {
  const first = result.prompts[0];
  if (first?.trim()) return truncate(first);
  return result.perspective_shift.trim() ? truncate(result.perspective_shift) : "Reflection prompts";
}
