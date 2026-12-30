/** Focus summaries: the last seven days and the tasks to start again. Pure. The caller passes the clock (asOf). */
import type { FocusSession } from "./focus";

export interface DayTotal {
  key: string;
  weekday: string;
  minutes: number;
  sessions: number;
}

export interface WeekSummary {
  days: DayTotal[];
  sessions: number;
  minutes: number;
  wentWell: number;
}

const weekdayFormat = new Intl.DateTimeFormat("en-GB", { weekday: "short" });
const dayKey = (date: Date) => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

/** Minutes and sessions per calendar day, oldest first, ending on the day of asOf (server local time). */
export function weekSummary(sessions: FocusSession[], asOf: number, days = 7): WeekSummary {
  const today = new Date(asOf);
  const slots: DayTotal[] = [];
  for (let back = days - 1; back >= 0; back--) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
    slots.push({ key: dayKey(day), weekday: weekdayFormat.format(day), minutes: 0, sessions: 0 });
  }
  const byKey = new Map(slots.map((slot) => [slot.key, slot]));
  let count = 0;
  let minutes = 0;
  let wentWell = 0;
  for (const session of sessions) {
    const at = new Date(session.at);
    const slot = Number.isNaN(at.getTime()) ? undefined : byKey.get(dayKey(at));
    if (!slot) continue;
    slot.minutes += session.minutes;
    slot.sessions += 1;
    count += 1;
    minutes += session.minutes;
    if (session.went === "good") wentWell += 1;
  }
  return { days: slots, sessions: count, minutes, wentWell };
}

/** Distinct task names, newest first, so the person can start the same task again in one tap. */
export function recentTasks(sessions: FocusSession[], limit = 3): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const session of sessions) {
    const task = session.task.trim();
    if (!task || seen.has(task)) continue;
    seen.add(task);
    out.push(task);
    if (out.length === limit) break;
  }
  return out;
}
