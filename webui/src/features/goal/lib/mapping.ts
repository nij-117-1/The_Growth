/** Pure mapping between the one shared goal and the records it lives in. Client-safe. */

export const GOAL_MINUTES = [10, 20, 30, 60] as const;
export type GoalMinutes = (typeof GOAL_MINUTES)[number];

/** Daily minutes to weekly hours, one decimal. */
export const hoursFromMinutes = (minutes: number): number => Math.round((minutes * 7 * 10) / 60) / 10;

/** Weekly hours back to daily minutes, to the nearest 5. Null when no time is set. */
export function minutesFromHours(hours: number | null | undefined): number | null {
  if (!hours || hours <= 0) return null;
  return Math.max(5, Math.round((hours * 60) / 7 / 5) * 5);
}

export const nearestGoalMinutes = (minutes: number | null | undefined): GoalMinutes =>
  minutes ? GOAL_MINUTES.reduce((best, item) => (Math.abs(item - minutes) < Math.abs(best - minutes) ? item : best)) : 20;

const key = (text: string) => text.trim().replace(/\s+/g, " ").replace(/[.!]+$/, "").toLowerCase();

export const sameGoal = (a: string, b: string): boolean => key(a) === key(b);

/** A short name for the field, taken from the goal: "Become a heart surgeon" gives "Heart surgeon". */
export function fieldFromGoal(goal: string, max = 80): string {
  const clean = goal.trim().replace(/\s+/g, " ").replace(/[.!]+$/, "");
  const short = clean.replace(/^(i want to |i'd like to )?(become |be )(an? |the )?/i, "") || clean;
  return (short.charAt(0).toUpperCase() + short.slice(1)).slice(0, max).trim();
}
