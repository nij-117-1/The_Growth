/** Turns a reminder into a calendar file (.ics), so it can ring when the app is closed. Pure. */
import type { Reminder } from "../types";
import { parseClock, stepMinutes } from "./schedule";

const DAY = 24 * 60;
const BYDAY = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
/** More than this many alarms a day would flood a calendar. */
export const MAX_DAILY_EVENTS = 24;

export interface CalendarEvent {
  /** Minutes after local midnight. */
  minute: number;
  rule: string;
  /** Days the rule may start on, 0 = Sunday. */
  weekdays: number[];
}

/** Null when this repeat cannot be written as a simple calendar rule. */
export function calendarEvents(reminder: Pick<Reminder, "every" | "unit" | "windowStart" | "windowEnd" | "weekdays">): CalendarEvent[] | null {
  const start = parseClock(reminder.windowStart);
  const end = parseClock(reminder.windowEnd);
  if (start === null || end === null || reminder.every < 1 || reminder.weekdays.length === 0) return null;
  const step = stepMinutes(reminder.every, reminder.unit);
  const weekly = (days: number[]) => `FREQ=WEEKLY;BYDAY=${days.map((day) => BYDAY[day]).join(",")}`;

  if (step % DAY === 0) {
    const every = step / DAY;
    if (every === 1) return [{ minute: start, rule: weekly(reminder.weekdays), weekdays: reminder.weekdays }];
    if (reminder.weekdays.length < 7) return null;
    return [{ minute: start, rule: `FREQ=DAILY;INTERVAL=${every}`, weekdays: reminder.weekdays }];
  }
  if (step > DAY) return null;
  const length = (end - start + DAY) % DAY || DAY;
  if (Math.ceil(length / step) > MAX_DAILY_EVENTS) return null;
  const events: CalendarEvent[] = [];
  for (let offset = 0; offset < length; offset += step) {
    const total = start + offset;
    // Times after midnight belong to the next weekday.
    const days = total >= DAY ? reminder.weekdays.map((day) => (day + 1) % 7).sort((a, b) => a - b) : reminder.weekdays;
    events.push({ minute: total % DAY, rule: weekly(days), weekdays: days });
  }
  return events;
}

const two = (value: number) => String(value).padStart(2, "0");
const escapeText = (text: string) => text.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");

/** A calendar file with "floating" local times: 21:00 stays 21:00 wherever the device is. */
export function toCalendar(name: string, events: CalendarEvent[], from: Date, uid: string): string {
  const stamp = from.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Growth//Reminders//EN"];
  events.forEach((event, index) => {
    const day = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    while (!event.weekdays.includes(day.getDay())) day.setDate(day.getDate() + 1);
    const date = `${day.getFullYear()}${two(day.getMonth() + 1)}${two(day.getDate())}`;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${uid}-${index}@growth`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${date}T${two(Math.floor(event.minute / 60))}${two(event.minute % 60)}00`,
      "DURATION:PT5M",
      `RRULE:${event.rule}`,
      `SUMMARY:${escapeText(name)}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeText(name)}`,
      "TRIGGER:PT0M",
      "END:VALARM",
      "END:VEVENT",
    );
  });
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}

export function downloadCalendar(name: string, events: CalendarEvent[], uid: string): void {
  const url = URL.createObjectURL(new Blob([toCalendar(name, events, new Date(), uid)], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "reminder.ics";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
