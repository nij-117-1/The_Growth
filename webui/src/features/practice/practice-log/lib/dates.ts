// src/features/practice/practice-log/lib/dates.ts
/** Pure calendar-day helpers on "YYYY-MM-DD" strings. Weeks start on Monday. No time zones involved. */

const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

/** Days since 1970-01-01 for a valid "YYYY-MM-DD", or null. */
export function dayNumber(day: string): number | null {
  const m = DAY_RE.exec(day);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const ms = Date.UTC(y, mo - 1, d);
  const check = new Date(ms);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) return null;
  return ms / MS_PER_DAY;
}

export function isValidDay(day: unknown): day is string {
  return typeof day === "string" && dayNumber(day) !== null;
}

export function dayFromNumber(n: number): string {
  return new Date(n * MS_PER_DAY).toISOString().slice(0, 10);
}

export function addDays(day: string, delta: number): string {
  const n = dayNumber(day);
  if (n === null) throw new Error(`Invalid day: ${day}`);
  return dayFromNumber(n + delta);
}

/** Monday of the week containing `day`. */
export function weekStartOf(day: string): string {
  const n = dayNumber(day);
  if (n === null) throw new Error(`Invalid day: ${day}`);
  // 1970-01-01 was a Thursday, which is index 3 when Monday is 0.
  const mondayIndex = (((n + 3) % 7) + 7) % 7;
  return dayFromNumber(n - mondayIndex);
}

/** The local calendar day of a Date, as "YYYY-MM-DD" (uses the runtime's time zone). */
export function localDay(date: Date): string {
  const y = String(date.getFullYear()).padStart(4, "0");
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
