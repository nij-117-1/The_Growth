// src/features/growth/lib/reviews.ts
/** Pure rules for weekly reviews. Weeks start on Monday and are named by that day (YYYY-MM-DD). */
import { addDays, dateKey } from "@/features/tools/tasks/lib/dates";

export const REVIEW_NAMESPACE = "growth.weekly-reviews";
export const REVIEW_TEXT_MAX = 2000;
export const REVIEW_LIMIT = 260;

export interface WeeklyReview {
  /** Monday of the week, YYYY-MM-DD. */
  week: string;
  wentWell: string;
  blocked: string;
  changeNext: string;
  updatedAt: string;
}

export function weekStart(date: Date): string {
  return dateKey(addDays(date, -((date.getDay() + 6) % 7)));
}

export function previousWeekStart(date: Date): string {
  return weekStart(addDays(date, -7));
}

/** Friday to Sunday asks for this week. Monday still asks for the week just finished. */
export function isReviewDue(reviews: readonly WeeklyReview[], now: Date): boolean {
  const day = now.getDay();
  const has = (week: string) => reviews.some((review) => review.week === week);
  if (day === 1) return !has(previousWeekStart(now)) && !has(weekStart(now));
  return (day === 0 || day >= 5) && !has(weekStart(now));
}

/** Keeps well-formed entries, one per week, newest week first. */
export function normalizeReviews(value: unknown): WeeklyReview[] {
  if (!Array.isArray(value)) return [];
  const byWeek = new Map<string, WeeklyReview>();
  const text = (input: unknown) => (typeof input === "string" ? input : "");
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const raw = item as Partial<Record<keyof WeeklyReview, unknown>>;
    if (typeof raw.week !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw.week)) continue;
    byWeek.set(raw.week, {
      week: raw.week,
      wentWell: text(raw.wentWell),
      blocked: text(raw.blocked),
      changeNext: text(raw.changeNext),
      updatedAt: text(raw.updatedAt),
    });
  }
  return [...byWeek.values()].sort((a, b) => b.week.localeCompare(a.week));
}
