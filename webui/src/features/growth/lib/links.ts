/** Pure rules that link My Path, goals, milestones and the weekly review. No I/O and no clock reads. */
import { addDays, dateKey, parseDateKey } from "../../tools/tasks/lib/dates";
import type { CareerPath } from "../../path/types";

export interface PathLink {
  goal: string;
  field: string;
  /** The current stage, or null when the path has no stages. */
  stageTitle: string | null;
  /** Unticked checkpoints of the current stage, in order. */
  openCheckpoints: string[];
  done: number;
  total: number;
}

export function pathLink(path: CareerPath): PathLink {
  const stage = path.stages.find((item) => item.id === path.stageId) ?? path.stages[0];
  const all = path.stages.flatMap((item) => item.checkpoints);
  return {
    goal: path.goal,
    field: path.field,
    stageTitle: stage?.title ?? null,
    openCheckpoints: stage?.checkpoints.filter((item) => !item.done).map((item) => item.text) ?? [],
    done: all.filter((item) => item.done).length,
    total: all.length,
  };
}

/** Compares wording only: case, spacing and a final full stop do not make a new item. */
export const sameKey = (text: string) => text.toLowerCase().replace(/\s+/g, " ").trim().replace(/[.!]+$/, "");

/** True when `text` is already among `existing`, also after `existing` was cut to `max` characters. */
export function isListed(text: string, existing: readonly string[], max = 300): boolean {
  const keys = new Set([sameKey(text), sameKey(text.trim().slice(0, max))]);
  return existing.some((item) => keys.has(sameKey(item)));
}

export interface WeekRange {
  from: string;
  to: string;
}

/** Monday to Sunday, as YYYY-MM-DD, for the week named by its Monday. */
export function weekRange(week: string): WeekRange {
  return { from: week, to: dateKey(addDays(parseDateKey(week), 6)) };
}

/** The last seven local days, today included. */
export function lastSevenDays(now: Date): WeekRange {
  return { from: dateKey(addDays(now, -6)), to: dateKey(now) };
}

export const inRange = (day: string, range: WeekRange) => day >= range.from && day <= range.to;

/** Items whose ISO time falls inside the range, by local calendar day. */
export function finishedIn<T>(items: readonly T[], at: (item: T) => string | null, range: WeekRange): T[] {
  return items.filter((item) => {
    const time = at(item);
    const date = time ? new Date(time) : null;
    return date !== null && !Number.isNaN(date.getTime()) && inRange(dateKey(date), range);
  });
}

/** Finished My Path sessions in the range, and on how many days. */
export function sessionsIn(done: readonly { date: string }[], range: WeekRange) {
  const inside = done.filter((entry) => inRange(entry.date, range));
  return { sessions: inside.length, days: new Set(inside.map((entry) => entry.date)).size };
}
