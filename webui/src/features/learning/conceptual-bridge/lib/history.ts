// src/features/learning/conceptual-bridge/lib/history.ts
/**
 * Pure helpers for the saved bridge history and the "inputs changed" check. No React, no I/O,
 * so they can be tested in plain Node.
 */
import { SavedBridgeSchema, type BridgeResponse, type SavedBridge } from "../types";

/** How many past bridges are kept. Older ones drop off the end. */
export const MAX_HISTORY = 20;

/** Keeps only entries that still match the schema, so a damaged store never breaks the page. */
export function sanitizeHistory(raw: unknown): SavedBridge[] {
  if (!Array.isArray(raw)) return [];
  const valid: SavedBridge[] = [];
  for (const item of raw) {
    const parsed = SavedBridgeSchema.safeParse(item);
    if (parsed.success) valid.push(parsed.data);
  }
  return valid.slice(0, MAX_HISTORY);
}

/** Adds a new result at the front. A result with the same id replaces the old entry. */
export function addToHistory(list: SavedBridge[], entry: SavedBridge): SavedBridge[] {
  return [entry, ...list.filter((item) => item.id !== entry.id)].slice(0, MAX_HISTORY);
}

/** Replaces the entry with the same id (for example after the learner edits their answer). */
export function replaceInHistory(list: SavedBridge[], entry: SavedBridge): SavedBridge[] {
  return list.map((item) => (item.id === entry.id ? entry : item));
}

export interface FormInputs {
  concept_a: string;
  concept_b: string;
  abstraction_depth: string;
}

/**
 * True when the form no longer matches the inputs the shown result was built from.
 * A result saved before inputs were stored has no inputs to compare, so it is never stale.
 */
export function inputsChanged(result: BridgeResponse | null, form: FormInputs): boolean {
  if (!result || result.concept_a === undefined || result.concept_b === undefined) return false;
  if (result.abstraction_depth === undefined) return false;
  return (
    result.concept_a.trim() !== form.concept_a.trim() ||
    result.concept_b.trim() !== form.concept_b.trim() ||
    result.abstraction_depth !== form.abstraction_depth
  );
}
