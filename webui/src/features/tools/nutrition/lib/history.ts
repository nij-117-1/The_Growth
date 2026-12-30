// src/features/tools/nutrition/lib/history.ts
/**
 * Recent nutrition checks kept on this device, newest first. Pure, so it can be tested in plain Node.
 * Stored values are parsed defensively: a damaged or older entry is dropped, not shown.
 */
import { NutritionAnalysisSchema, type NutritionAnalysis } from "../types";

export const HISTORY_LIMIT = 8;

export interface NutritionCheckEntry {
  id: string;
  /** ISO time the check finished, written when it was saved. */
  savedAt: string;
  /** Short name for the list, from the foods checked. */
  label: string;
  score: number;
  result: NutritionAnalysis;
}

const LABEL_MAX = 60;

export function checkLabel(result: NutritionAnalysis): string {
  const joined = result.items_checked.map((item) => item.replace(/\s+/g, " ").trim()).filter(Boolean).join(", ");
  if (!joined) return "Food check";
  return joined.length > LABEL_MAX ? `${joined.slice(0, LABEL_MAX - 1).trimEnd()}…` : joined;
}

/** Puts the new check first, drops any entry with the same id, and keeps only HISTORY_LIMIT. */
export function addCheck(list: NutritionCheckEntry[], entry: NutritionCheckEntry): NutritionCheckEntry[] {
  return [entry, ...list.filter((item) => item.id !== entry.id)].slice(0, HISTORY_LIMIT);
}

/** Reads the stored value. Anything that is not a valid saved check is skipped. */
export function parseHistory(raw: unknown): NutritionCheckEntry[] {
  if (!Array.isArray(raw)) return [];
  const entries: NutritionCheckEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const candidate = item as Partial<NutritionCheckEntry>;
    const parsed = NutritionAnalysisSchema.safeParse(candidate.result);
    if (typeof candidate.id !== "string" || typeof candidate.savedAt !== "string" || !parsed.success) continue;
    entries.push({
      id: candidate.id,
      savedAt: candidate.savedAt,
      label: typeof candidate.label === "string" && candidate.label ? candidate.label : checkLabel(parsed.data),
      score: parsed.data.health_score,
      result: candidate.result as NutritionAnalysis,
    });
    if (entries.length === HISTORY_LIMIT) break;
  }
  return entries;
}
