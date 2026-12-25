/** Focus sessions. Pure. */
export const FOCUS_MINUTES = [10, 15, 25, 45] as const;
export const WENT = ["hard", "okay", "good"] as const;
export type Went = (typeof WENT)[number];
export const WENT_LABELS: Record<Went, string> = { hard: "Hard going", okay: "Okay", good: "Went well" };
export const FOCUS_LIMIT = 300;
export const TASK_MAX = 200;

export interface FocusSession {
  id: string;
  at: string;
  task: string;
  minutes: number;
  distractions: number;
  went: Went;
}

export function normalizeFocus(value: unknown): FocusSession[] {
  if (!Array.isArray(value)) return [];
  return (value as Partial<FocusSession>[])
    .filter((s): s is FocusSession => Boolean(s) && typeof s?.id === "string" && typeof s.at === "string" && typeof s.task === "string" && typeof s.minutes === "number" && typeof s.distractions === "number" && WENT.includes(s.went as Went))
    .slice(0, FOCUS_LIMIT);
}

export interface Running {
  id: string;
  task: string;
  planned: number;
  /** ms since 1970 */
  startedAt: number;
  distractions: number;
}

export function parseRunning(text: string): Running | null {
  try {
    const r = JSON.parse(text) as Partial<Running>;
    return typeof r.id === "string" && typeof r.task === "string" && typeof r.planned === "number" && typeof r.startedAt === "number" && typeof r.distractions === "number" ? (r as Running) : null;
  } catch {
    return null;
  }
}

/** Whole minutes spent, never more than planned. */
export const spentMinutes = (run: Running, now: number) => Math.max(0, Math.min(run.planned, Math.round((now - run.startedAt) / 60_000)));
