// src/features/growth/lib/reviews.ts
/** Pure rules for weekly reviews. Weeks start on Monday and are named by that day (YYYY-MM-DD). */
import { addDays, dateKey } from "@/features/tools/tasks/lib/dates";

export const REVIEW_NAMESPACE = "growth.weekly-reviews";
export const REVIEW_TEXT_MAX = 2000;
export const REVIEW_LIMIT = 260;

/** Whether the change chosen last week happened. "" means not answered. */
export const CHANGE_CHECK_OPTIONS = [
  { value: "yes", label: "Done" },
  { value: "partly", label: "Partly" },
  { value: "no", label: "Not yet" },
] as const;
export type ChangeCheck = "" | (typeof CHANGE_CHECK_OPTIONS)[number]["value"];

const CHANGE_CHECK_VALUES: readonly string[] = CHANGE_CHECK_OPTIONS.map((option) => option.value);

export interface WeeklyReview {
  /** Monday of the week, YYYY-MM-DD. */
  week: string;
  wentWell: string;
  blocked: string;
  changeNext: string;
  updatedAt: string;
  /** Written on the week after: did the change chosen then happen? Missing in older entries. */
  lastChangeDone?: ChangeCheck;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function weekStart(date: Date): string {
  return dateKey(addDays(date, -((date.getDay() + 6) % 7)));
}

export function previousWeekStart(date: Date): string {
  return weekStart(addDays(date, -7));
}

/** Moves a YYYY-MM-DD week by whole weeks. Noon avoids daylight-saving edges. */
export function shiftWeek(week: string, weeks: number): string {
  const [year, month, day] = week.split("-").map(Number);
  return dateKey(addDays(new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1, 12), weeks * 7));
}

/** "28 Dec" or, with the year, "28 Dec 2026". Plain English month names, so server and browser agree. */
export function formatWeekDate(week: string, withYear = false): string {
  const [year, month, day] = week.split("-").map(Number);
  const label = `${day} ${MONTHS[(month ?? 1) - 1] ?? ""}`;
  return withYear ? `${label} ${year}` : label;
}

/** The saved review for the week before `week`, if there is one. */
export function previousReview(reviews: readonly WeeklyReview[], week: string): WeeklyReview | null {
  const before = shiftWeek(week, -1);
  return reviews.find((review) => review.week === before) ?? null;
}

/** How many of the last `weeks` weeks (this one included) have a saved review. */
export function reviewedWeeksCount(reviews: readonly WeeklyReview[], now: Date, weeks = 8): number {
  const current = weekStart(now);
  const window = new Set(Array.from({ length: weeks }, (_, index) => shiftWeek(current, -index)));
  return reviews.filter((review) => window.has(review.week)).length;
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
      lastChangeDone: typeof raw.lastChangeDone === "string" && CHANGE_CHECK_VALUES.includes(raw.lastChangeDone) ? (raw.lastChangeDone as ChangeCheck) : "",
    });
  }
  return [...byWeek.values()].sort((a, b) => b.week.localeCompare(a.week));
}
