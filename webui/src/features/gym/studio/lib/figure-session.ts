/** Pure helpers for the figure drawing timer: the plan in words and the saved-session summary. */
import { addDays, dateKey, parseDateKey } from "../../../tools/tasks/lib/dates";
import { rowsFor, type StudioRow } from "./results";

/** "30 sec", "5 min", "2 min 30 sec". */
export function durationText(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (minutes === 0) return `${rest} sec`;
  return rest === 0 ? `${minutes} min` : `${minutes} min ${rest} sec`;
}

/** "5 poses × 1 min = 5 min": the plan before the person starts. */
export function planText(seconds: number, poses: number): string {
  return `${poses} poses × ${durationText(seconds)} = ${durationText(seconds * poses)}`;
}

export interface FigureTotals {
  sessions: number;
  poses: number;
}

/** Figure sessions in the 7 days ending on `today`, and in all saved results. */
export function figureSummary(rows: readonly StudioRow[], today: string): { week: FigureTotals; all: FigureTotals } {
  const from = dateKey(addDays(parseDateKey(today), -6));
  const figure = rowsFor(rows, "figure");
  const totals = (list: readonly StudioRow[]): FigureTotals => ({
    sessions: list.length,
    poses: list.reduce((sum, row) => sum + row.correct, 0),
  });
  return {
    week: totals(figure.filter((row) => row.day >= from && row.day <= today)),
    all: totals(figure),
  };
}
