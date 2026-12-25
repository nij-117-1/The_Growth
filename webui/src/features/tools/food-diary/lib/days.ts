// src/features/tools/food-diary/lib/days.ts
/** Pure calendar-day helpers on "YYYY-MM-DD" strings. No time zones: the device sends its own day. */

const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;
/** The device day may differ from the server day by this many days (time zones), no more. */
const MAX_DAY_SKEW = 2;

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

export function isDayKey(value: unknown): value is string {
  return typeof value === "string" && dayNumber(value) !== null;
}

export function dayFromNumber(n: number): string {
  return new Date(n * MS_PER_DAY).toISOString().slice(0, 10);
}

/** Shifts a day by a number of days. Returns the input unchanged if it is not a valid day. */
export function shiftDay(day: string, delta: number): string {
  const n = dayNumber(day);
  return n === null ? day : dayFromNumber(n + delta);
}

/** The device's day when it is close to the server's day, otherwise the server's day. */
export function resolveDay(clientDay: unknown, serverDay: string): string {
  const client = isDayKey(clientDay) ? dayNumber(clientDay) : null;
  const server = dayNumber(serverDay);
  if (client !== null && server !== null && Math.abs(client - server) <= MAX_DAY_SKEW) return clientDay as string;
  return serverDay;
}

/** The calendar day of a Date on this device, as "YYYY-MM-DD" (local time, not UTC). */
export function localDayKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Device clock as "HH:MM". */
export function localTimeKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** The last `count` days ending at `day`, oldest first. */
export function lastDays(day: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => shiftDay(day, i - (count - 1)));
}
