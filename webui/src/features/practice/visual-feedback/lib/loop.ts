// src/features/practice/visual-feedback/lib/loop.ts
/**
 * Pure helper for the practice loop: per skill, the newest critique, its average, and how it moved
 * since the attempt before (same skill and rubric). Client-safe and testable.
 */
import type { VisualFeedbackEntry } from "../types";
import { newestFirst, normaliseSkill, overallRating, previousAttempt, round1 } from "./stats";

export interface SkillProgress {
  skill: string;
  rubricId: string;
  /** Saved critiques with this skill name, any rubric. */
  count: number;
  latest: VisualFeedbackEntry;
  /** Average of the latest critique, 1 decimal, or null when it has no ratings. */
  latestAverage: number | null;
  /** Latest average minus the previous attempt's average (same rubric), or null with no earlier attempt. */
  change: number | null;
  /** The fixes from the latest critique, as the model wrote them. */
  fixes: string[];
}

/** One card per skill, most recent first, at most `limit` cards. Does not change the input. */
export function skillProgress(entries: readonly VisualFeedbackEntry[], limit = 4): SkillProgress[] {
  const sorted = newestFirst(entries);
  const seen = new Set<string>();
  const cards: SkillProgress[] = [];
  for (const latest of sorted) {
    const key = normaliseSkill(latest.skill);
    if (!key || seen.has(key)) continue;
    seen.add(key);

    const latestAverage = overallRating(latest);
    const earlier = previousAttempt(entries, latest.skill, latest.rubricId, latest.createdAt);
    const earlierAverage = earlier ? overallRating(earlier) : null;
    const change =
      latestAverage !== null && earlierAverage !== null ? round1(latestAverage - earlierAverage) : null;

    cards.push({
      skill: latest.skill,
      rubricId: latest.rubricId,
      count: sorted.filter((entry) => normaliseSkill(entry.skill) === key).length,
      latest,
      latestAverage: latestAverage === null ? null : round1(latestAverage),
      change,
      fixes: latest.fixes.slice(0, 3),
    });
    if (cards.length >= limit) break;
  }
  return cards;
}
