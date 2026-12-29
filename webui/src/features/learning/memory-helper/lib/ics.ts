// src/features/learning/memory-helper/lib/ics.ts
/**
 * Builds an iCalendar (.ics, RFC 5545) file for a retention plan. One all-day
 * event per review step, dated from a start date plus the step's offset.
 * Pure: no React and no DOM, so it can be unit tested.
 */
import type { RetentionStep } from "../types";

export interface RetentionCalendarInput {
  /** Name of the set, used in each event title. */
  setName: string;
  /** Start date as "YYYY-MM-DD" (the day the plan begins). */
  startDate: string;
  steps: RetentionStep[];
  /** Timestamp for DTSTAMP. Defaults to now. */
  now?: Date;
}

export interface RetentionCalendar {
  ics: string;
  /** Number of steps written as events. */
  scheduled: number;
  /** Steps with no usable day offset (for example "Step 3" or sub-day times), not exported. */
  unscheduled: RetentionStep[];
}

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MAX_TITLE = 60;
const encoder = new TextEncoder();

function pad(value: number, width = 2): string {
  return String(value).padStart(width, "0");
}

/**
 * Reads a step label such as "Day 3", "Week 2", "3 days", "Month 1" or "Today".
 * Returns the offset in days, or null when the label has no day-level time.
 */
export function parseStepOffset(when: string): number | null {
  const text = when.trim();
  if (/^today\b/i.test(text)) return 0;
  if (/^tomorrow\b/i.test(text)) return 1;

  const labelled = /\b(day|week|month)s?\s*#?(\d+)\b/i.exec(text);
  const counted = /\b(\d+)\s*(day|week|month)s?\b/i.exec(text);
  let unit: string | undefined;
  let count: number | undefined;
  if (labelled) {
    unit = labelled[1];
    count = Number(labelled[2]);
  } else if (counted) {
    count = Number(counted[1]);
    unit = counted[2];
  }
  if (unit === undefined || count === undefined || !Number.isFinite(count)) return null;

  const normalised = unit.toLowerCase();
  if (normalised === "day") return count;
  if (normalised === "week") return count * 7;
  // Months are handled by calendar arithmetic in addDays, so return null here and let the caller use monthOffset.
  return null;
}

/** Month count for "Month N" labels, or null when the label is not a month. */
export function parseMonthOffset(when: string): number | null {
  const match = /\bmonth\s*s?\s*#?(\d+)\b/i.exec(when) ?? /\b(\d+)\s*months?\b/i.exec(when);
  if (!match) return null;
  const count = Number(match[1]);
  return Number.isFinite(count) ? count : null;
}

function parseStartDate(value: string): { year: number; month: number; day: number } {
  const match = DATE_PATTERN.exec(value);
  if (!match) throw new Error(`Start date must be YYYY-MM-DD, got "${value}"`);
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

/** The calendar day `offsetDays` after start, or `months` months after start when given. */
function dayAt(start: { year: number; month: number; day: number }, offsetDays: number, months = 0): string {
  // Clamp to the last day of the target month, so 31 January + 1 month is 28 February, not 3 March.
  const targetMonth = start.month - 1 + months;
  const lastDay = new Date(Date.UTC(start.year, targetMonth + 1, 0)).getUTCDate();
  const date = new Date(Date.UTC(start.year, targetMonth, Math.min(start.day, lastDay) + offsetDays));
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}`;
}

/** The day after a YYYYMMDD string, used as the exclusive end of an all-day event. */
function nextDay(day: string): string {
  const date = new Date(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(4, 6)) - 1, Number(day.slice(6, 8)) + 1));
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}`;
}

function utcStamp(date: Date): string {
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(date.getUTCHours())}${pad(
    date.getUTCMinutes(),
  )}${pad(date.getUTCSeconds())}Z`;
}

/** Escapes a TEXT value per RFC 5545 section 3.3.11. */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

/** Folds a content line to 75 octets, never splitting a UTF-8 character. */
export function foldIcsLine(line: string): string {
  const parts: string[] = [];
  let current = "";
  let bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    const limit = parts.length === 0 ? 75 : 74; // continuation lines start with a space
    if (bytes + size > limit) {
      parts.push(current);
      current = "";
      bytes = 0;
    }
    current += char;
    bytes += size;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

function shortName(name: string): string {
  const oneLine = name.replace(/\s+/g, " ").trim() || "saved set";
  return oneLine.length > MAX_TITLE ? `${oneLine.slice(0, MAX_TITLE)}…` : oneLine;
}

/** Builds the .ics text. Lines end with CRLF as RFC 5545 requires. */
export function buildRetentionCalendar({ setName, startDate, steps, now = new Date() }: RetentionCalendarInput): RetentionCalendar {
  const start = parseStartDate(startDate);
  const stamp = utcStamp(now);
  const name = shortName(setName);
  const unscheduled: RetentionStep[] = [];
  const events: string[] = [];
  const seed = now.getTime().toString(36);

  steps.forEach((step, index) => {
    const days = parseStepOffset(step.when);
    const months = days === null ? parseMonthOffset(step.when) : null;
    if (days === null && months === null) {
      unscheduled.push(step);
      return;
    }
    const day = dayAt(start, days ?? 0, months ?? 0);
    const position = `Step ${index + 1} of ${steps.length} (${step.when})`;
    const lines = [
      "BEGIN:VEVENT",
      `UID:${seed}-${index}@memory-helper`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${day}`,
      `DTEND;VALUE=DATE:${nextDay(day)}`,
      `SUMMARY:${escapeIcsText(`Memory review: ${name} (step ${index + 1})`)}`,
      `DESCRIPTION:${escapeIcsText(`${position}\n\n${step.task}`)}`,
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    ];
    events.push(lines.map(foldIcsLine).join("\r\n"));
  });

  const header = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//The Growth//Memory Helper//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ].map(foldIcsLine);

  const ics = [...header, ...events, "END:VCALENDAR"].join("\r\n") + "\r\n";
  return { ics, scheduled: events.length, unscheduled };
}
