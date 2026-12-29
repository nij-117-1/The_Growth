// src/features/tools/daily-schedule/lib/dates.ts
/** Calendar-day helpers. A day key is a YYYY-MM-DD string in the browser's local time zone. */

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

/** True for a YYYY-MM-DD string that is a real calendar day. Rejects 2027-13-01 and 2027-02-30, which Date would roll over. */
export function isDateKey(value: unknown): value is string {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return false;
  const date = parseDateKey(value);
  return !Number.isNaN(date.getTime()) && dateKey(date) === value;
}

export function dateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

/** Whole calendar days from one day key to another (negative when `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  const a = parseDateKey(from);
  const b = parseDateKey(to);
  return Math.round((b.getTime() - a.getTime()) / DAY_MS);
}

/** Day keys from `from` to `to`, inclusive, oldest first. Empty when `to` is before `from`. */
export function dayRange(from: string, to: string): string[] {
  const count = daysBetween(from, to) + 1;
  if (count <= 0) return [];
  const start = parseDateKey(from);
  return Array.from({ length: count }, (_, index) => dateKey(addDays(start, index)));
}

/** Monday of the week that contains the day, as a day key. Weeks run Monday to Sunday. */
export function weekStartKey(key: string): string {
  const date = parseDateKey(key);
  const offset = (date.getDay() + 6) % 7;
  return dateKey(addDays(date, -offset));
}

/** 0 = Sunday ... 6 = Saturday. */
export function weekdayOf(key: string): number {
  return parseDateKey(key).getDay();
}
