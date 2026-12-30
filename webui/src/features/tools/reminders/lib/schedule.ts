// src/features/tools/reminders/lib/schedule.ts
/**
 * Works out when a reminder fires, in the browser's local time zone. Times are predictable:
 * - Shorter than a day: counted from the window start, each day. "Every 2 hours, 09:00 to 21:00"
 *   fires at 09:00, 11:00, ... 19:00. The window end itself is not included.
 * - Whole days (days, or a multiple of 24 hours): at the window start, every N days counted from
 *   the day the reminder was made. A day that is not allowed moves to the next allowed one.
 * - Longer odd steps (for example 36 hours): counted from the first window start, and a time that
 *   lands outside the window or weekdays is skipped.
 * Nothing fires before the reminder was created.
 */
import type { Reminder, ReminderUnit } from "../types";

const DAY_MINUTES = 24 * 60;
/** Missed times older than this are not reported (for example a laptop asleep for weeks). */
const MAX_CATCH_UP_MS = 7 * DAY_MINUTES * 60_000;

export function parseClock(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

export function formatClock(minutesOfDay: number): string {
  const hours = Math.floor(minutesOfDay / 60);
  const minutes = minutesOfDay % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function inWindow(minuteOfDay: number, start: number, end: number): boolean {
  if (start === end) return true;
  return start < end ? minuteOfDay >= start && minuteOfDay < end : minuteOfDay >= start || minuteOfDay < end;
}

export function stepMinutes(every: number, unit: ReminderUnit): number {
  if (unit === "minutes") return every;
  if (unit === "hours") return every * 60;
  return every * DAY_MINUTES;
}

/** A local calendar day as a whole number, so day differences ignore clock changes. */
function dayNumber(date: Date): number {
  return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / (DAY_MINUTES * 60_000));
}

/** `minutes` after local midnight of the day `offset` days from `base`. */
function at(base: Date, offset: number, minutes: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset, 0, minutes);
}

/** Fire times in (after, upTo], oldest first. */
export function occurrencesBetween(reminder: Reminder, after: Date, upTo: Date): Date[] {
  if (!reminder.enabled || reminder.weekdays.length === 0 || reminder.every < 1) return [];
  const start = parseClock(reminder.windowStart);
  const end = parseClock(reminder.windowEnd);
  const createdMs = Date.parse(reminder.createdAt);
  if (start === null || end === null || Number.isNaN(createdMs)) return [];

  const fromMs = Math.max(after.getTime(), createdMs, upTo.getTime() - MAX_CATCH_UP_MS);
  const from = new Date(fromMs);
  const step = stepMinutes(reminder.every, reminder.unit);
  const created = new Date(createdMs);
  const due: Date[] = [];
  const add = (time: Date) => {
    const ms = time.getTime();
    if (ms > fromMs && ms <= upTo.getTime()) due.push(time);
  };
  const allowed = (date: Date) => reminder.weekdays.includes(date.getDay());

  // Begin one day early so a window that crosses midnight is included.
  const firstOffset = -1;
  const lastOffset = dayNumber(upTo) - dayNumber(from);

  if (step % DAY_MINUTES === 0) {
    const every = step / DAY_MINUTES;
    for (let offset = 0; offset <= lastOffset; offset += 1) {
      const day = at(from, offset, start);
      if (!allowed(day)) continue;
      // Fires when a due day falls after the previous allowed day, up to and including this one.
      let gap = 1;
      while (!allowed(at(from, offset - gap, start))) gap += 1;
      const since = dayNumber(day) - dayNumber(created);
      if (since >= 0 && Math.floor(since / every) > Math.floor((since - gap) / every)) add(day);
    }
  } else if (step < DAY_MINUTES) {
    const length = (end - start + DAY_MINUTES) % DAY_MINUTES || DAY_MINUTES;
    for (let offset = firstOffset; offset <= lastOffset; offset += 1) {
      for (let minute = 0; minute < length; minute += step) {
        const time = at(from, offset, start + minute);
        if (allowed(time)) add(time);
      }
    }
  } else {
    const anchor = at(created, 0, start).getTime();
    const stepMs = step * 60_000;
    for (let index = Math.max(0, Math.floor((fromMs - anchor) / stepMs)); anchor + index * stepMs <= upTo.getTime(); index += 1) {
      const time = new Date(anchor + index * stepMs);
      if (allowed(time) && inWindow(time.getHours() * 60 + time.getMinutes(), start, end)) add(time);
    }
  }
  return due;
}

/** The first fire time after `now`, looking far enough ahead for the longest repeat. */
export function nextOccurrence(reminder: Reminder, now: Date): Date | null {
  const span = Math.ceil(stepMinutes(reminder.every, reminder.unit) / DAY_MINUTES) * DAY_MINUTES * 60_000;
  for (let week = 0; week * MAX_CATCH_UP_MS <= span + MAX_CATCH_UP_MS; week += 1) {
    const from = new Date(now.getTime() + week * MAX_CATCH_UP_MS);
    const next = occurrencesBetween(reminder, from, new Date(from.getTime() + MAX_CATCH_UP_MS))[0];
    if (next) return next;
  }
  return null;
}

/** The earliest next fire time across the given reminders, only if it is still today (local time). */
export function nextFireToday(reminders: Reminder[], now: Date): { name: string; at: Date } | null {
  let best: { name: string; at: Date } | null = null;
  for (const reminder of reminders) {
    if (!reminder.enabled) continue;
    const at = nextOccurrence(reminder, now);
    if (at && (!best || at < best.at)) best = { name: reminder.name, at };
  }
  if (!best || best.at.toDateString() !== now.toDateString()) return null;
  return best;
}
