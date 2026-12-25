/** Pure summaries of saved studio drill results. */
import { addDays, dateKey, parseDateKey } from "../../../tools/tasks/lib/dates";

/** One saved result. `activity` is dot separated, for example "ear.easy.Octave" or "rhythm.Easy". */
export interface StudioRow {
  /** YYYY-MM-DD, worked out on the server. */
  day: string;
  activity: string;
  correct: number;
  total: number;
}

const matches = (row: StudioRow, prefix: string) => row.activity === prefix || row.activity.startsWith(`${prefix}.`);
export const rowsFor = (rows: readonly StudioRow[], prefix: string) => rows.filter((row) => matches(row, prefix));

function percent(rows: readonly StudioRow[]): number | null {
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  return total ? Math.round((100 * rows.reduce((sum, row) => sum + row.correct, 0)) / total) : null;
}

/** Accuracy over the last 7 days and the 7 days before. Null when there is nothing to show. */
export function weekTrend(rows: readonly StudioRow[], today: string): { now: number | null; before: number | null } {
  const back = (days: number) => dateKey(addDays(parseDateKey(today), -days));
  const from = back(6);
  const earlier = back(13);
  return {
    now: percent(rows.filter((row) => row.day >= from && row.day <= today)),
    before: percent(rows.filter((row) => row.day >= earlier && row.day < from)),
  };
}

/** Answer names (the last part of "ear.<mode>.<name>") missed most in the last 60 answers, worst first. */
export function weakest(rows: readonly StudioRow[], prefix: string, limit = 2): string[] {
  const stats = new Map<string, { right: number; total: number }>();
  for (const row of rowsFor(rows, prefix).slice(-60)) {
    const name = row.activity.slice(prefix.length + 1);
    const old = stats.get(name) ?? { right: 0, total: 0 };
    stats.set(name, { right: old.right + row.correct, total: old.total + row.total });
  }
  return [...stats]
    .filter(([name, s]) => name && s.total >= 3 && s.right / s.total < 0.8)
    .sort((a, b) => a[1].right / a[1].total - b[1].right / b[1].total)
    .slice(0, limit)
    .map(([name]) => name);
}
