// src/features/practice/visual-feedback/lib/summary.ts
/**
 * Stable summary for the Progress Hub. Server-only.
 *
 * getVisualFeedbackSummary(username, scope) returns a VisualFeedbackSummary (see stats.ts):
 *   {
 *     count: number;                        // saved critiques for the active master subject
 *     lastAt: string | null;                // ISO time of the newest one
 *     averageRatingLast3: number | null;    // mean overall rating (1-5, 1 decimal) of the 3 newest
 *     averageRatingPrev3: number | null;    // same for the 3 before those; null with fewer than 4
 *     weakestCriterion: string | null;      // label of the lowest-rated criterion over the 3 newest
 *   }
 * With no critiques: count 0 and every other field null. Never throws for empty data.
 * `scope` comes from getMasterSubjectScope(username). Do not rename these fields.
 */
import "server-only";
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { readEntries } from "./store";
import { summarise, type VisualFeedbackSummary } from "./stats";

export type { VisualFeedbackSummary };

export async function getVisualFeedbackSummary(username: string, scope: MasterSubjectScope): Promise<VisualFeedbackSummary> {
  return summarise(await readEntries(username, scope));
}
