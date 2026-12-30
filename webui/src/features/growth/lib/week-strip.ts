// src/features/growth/lib/week-strip.ts
/**
 * Pure rules for the "This week" strip on My Growth: what was finished on each of the last
 * seven days. No I/O and no clock reads. The day keys come in from the server page.
 */

export interface WeekInput {
  /** Seven day keys (YYYY-MM-DD), oldest first, ending today. */
  days: string[];
  /** Habits done per day. Null when the habit data could not be read. */
  habits: Record<string, number> | null;
  /** Tasks completed per day. Null when the task data could not be read. */
  tasks: Record<string, number> | null;
  /** Practice days (mind gym or practice log), one per day. Null when unreadable. */
  practice: Record<string, number> | null;
}

export interface DayPart {
  label: string;
  count: number;
}

export interface WeekDay {
  day: string;
  /** Total finished that day across the sources that could be read. */
  total: number;
  parts: DayPart[];
}

export interface WeekStrip {
  days: WeekDay[];
  /** Days with at least one thing finished. */
  activeDays: number;
  /** Total finished over the seven days. */
  total: number;
  /** Names of the sources that could not be read. Empty when all could. */
  unreadable: string[];
}

/** Counts keys, e.g. one day key per completed task. */
export function countBy(keys: readonly string[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const key of keys) out[key] = (out[key] ?? 0) + 1;
  return out;
}

/** One per day that has any entry: a practice day counts once however many sessions it had. */
export function distinctDays(keys: readonly string[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const key of keys) out[key] = 1;
  return out;
}

const SOURCES = ["habits", "tasks", "practice"] as const;

export function buildWeekStrip(input: WeekInput): WeekStrip {
  const unreadable = SOURCES.filter((source) => input[source] === null);

  const days: WeekDay[] = input.days.map((day) => {
    const parts: DayPart[] = [];
    for (const source of SOURCES) {
      const counts = input[source];
      if (counts === null) continue;
      const count = counts[day] ?? 0;
      if (count > 0) parts.push({ label: source, count });
    }
    return { day, total: parts.reduce((sum, part) => sum + part.count, 0), parts };
  });

  return {
    days,
    activeDays: days.filter((day) => day.total > 0).length,
    total: days.reduce((sum, day) => sum + day.total, 0),
    unreadable,
  };
}

/** "2 habits, 1 task, practice" style text for one day. Empty when nothing was finished. */
export function describeParts(parts: DayPart[]): string {
  return parts
    .map((part) => {
      if (part.label === "practice") return "practice";
      const noun = part.count === 1 ? part.label.replace(/s$/, "") : part.label;
      return `${part.count} ${noun}`;
    })
    .join(", ");
}
