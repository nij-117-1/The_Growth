// src/features/practice/visual-feedback/lib/stats.ts
/** Pure maths over saved critiques: overall rating, ratings over time, and the summary numbers. */
import type { VisualFeedbackEntry } from "../types";

export interface VisualFeedbackSummary {
  /** Saved critiques for the active master subject. */
  count: number;
  /** ISO time of the newest critique, or null when there are none. */
  lastAt: string | null;
  /** Mean overall rating (1 to 5, one decimal) of the 3 newest critiques, or null when there are none. */
  averageRatingLast3: number | null;
  /** Mean overall rating of the 3 critiques before those, or null when there are fewer than 4 critiques. */
  averageRatingPrev3: number | null;
  /** Label of the criterion with the lowest mean rating over the 3 newest critiques, or null. */
  weakestCriterion: string | null;
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function mean(values: number[]): number | null {
  return values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : null;
}

/** Mean of a critique's criterion ratings, or null when it has none. */
export function overallRating(entry: Pick<VisualFeedbackEntry, "criteria">): number | null {
  return mean(entry.criteria.map((c) => c.rating));
}

/** Newest first. Does not change the input. */
export function newestFirst<T extends { createdAt: string }>(entries: readonly T[]): T[] {
  return [...entries].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

function averageOf(entries: VisualFeedbackEntry[]): number | null {
  const value = mean(entries.flatMap((entry) => overallRating(entry) ?? []));
  return value === null ? null : round1(value);
}

export function summarise(entries: readonly VisualFeedbackEntry[]): VisualFeedbackSummary {
  const sorted = newestFirst(entries);
  const last3 = sorted.slice(0, 3);
  const prev3 = sorted.slice(3, 6);

  const byCriterion = new Map<string, number[]>();
  for (const entry of last3) {
    for (const c of entry.criteria) byCriterion.set(c.label, [...(byCriterion.get(c.label) ?? []), c.rating]);
  }
  let weakest: { label: string; value: number } | null = null;
  for (const [label, ratings] of byCriterion) {
    const value = mean(ratings) ?? 5;
    if (!weakest || value < weakest.value) weakest = { label, value };
  }

  return {
    count: sorted.length,
    lastAt: sorted[0]?.createdAt ?? null,
    averageRatingLast3: averageOf(last3),
    averageRatingPrev3: averageOf(prev3),
    weakestCriterion: weakest?.label ?? null,
  };
}

export function normaliseSkill(skill: string): string {
  return skill.trim().toLowerCase().replace(/\s+/g, " ");
}

export interface CriterionSeries {
  key: string;
  label: string;
  /** Ratings oldest to newest. */
  ratings: number[];
}

/**
 * Ratings per criterion for one skill, oldest to newest. Returns [] when fewer than 2 critiques
 * share that skill, so the caller shows no trend.
 */
export function ratingsOverTime(entries: readonly VisualFeedbackEntry[], skill: string): CriterionSeries[] {
  const wanted = normaliseSkill(skill);
  const same = newestFirst(entries).filter((entry) => normaliseSkill(entry.skill) === wanted).reverse();
  if (same.length < 2) return [];
  const series = new Map<string, CriterionSeries>();
  for (const entry of same) {
    for (const c of entry.criteria) {
      const existing = series.get(c.key) ?? { key: c.key, label: c.label, ratings: [] };
      existing.ratings.push(c.rating);
      series.set(c.key, existing);
    }
  }
  return [...series.values()].filter((item) => item.ratings.length >= 2);
}

/** Skills that have at least two critiques, with their counts, most-used first. */
export function skillsWithTrend(entries: readonly VisualFeedbackEntry[]): { skill: string; count: number }[] {
  const counts = new Map<string, { skill: string; count: number }>();
  for (const entry of entries) {
    const key = normaliseSkill(entry.skill);
    if (!key) continue;
    const current = counts.get(key) ?? { skill: entry.skill, count: 0 };
    counts.set(key, { skill: current.skill, count: current.count + 1 });
  }
  return [...counts.values()].filter((item) => item.count >= 2).sort((a, b) => b.count - a.count);
}

/** The newest critique of the same skill and rubric made before `before` (ISO time), or null. */
export function previousAttempt(
  entries: readonly VisualFeedbackEntry[],
  skill: string,
  rubricId: string,
  before?: string,
): VisualFeedbackEntry | null {
  const wanted = normaliseSkill(skill);
  return (
    newestFirst(entries).find(
      (entry) =>
        normaliseSkill(entry.skill) === wanted &&
        entry.rubricId === rubricId &&
        (!before || Date.parse(entry.createdAt) < Date.parse(before)),
    ) ?? null
  );
}

/** The most recently used skill names, newest first, one per skill. */
export function recentSkills(entries: readonly VisualFeedbackEntry[], limit = 4): { skill: string; rubricId: string }[] {
  const seen = new Map<string, { skill: string; rubricId: string }>();
  for (const entry of newestFirst(entries)) {
    const key = normaliseSkill(entry.skill);
    if (key && !seen.has(key)) seen.set(key, { skill: entry.skill, rubricId: entry.rubricId });
    if (seen.size >= limit) break;
  }
  return [...seen.values()];
}
