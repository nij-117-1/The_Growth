/** Dated session results, so "last month against now" can be shown. Pure. Practice counts, not ability scores. */
export const RESULT_AREAS = ["think", "maths", "memory", "ideas", "focus"] as const;
export type ResultArea = (typeof RESULT_AREAS)[number];

export interface SessionResult {
  /** The same key replaces the earlier entry. */
  key: string;
  /** ISO time, set on the server. */
  at: string;
  area: ResultArea;
  activity: string;
  /** Right answers. For ideas: ideas listed. For focus: minutes. */
  correct: number;
  /** Questions. For ideas: kinds of ideas (0 if not said). For focus: distractions. */
  total: number;
}

export const RESULT_LIMIT = 3000;
const DAY_MS = 86_400_000;
const count = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? Math.min(10_000, Math.max(0, Math.floor(value))) : 0);

export function normalizeResults(value: unknown): SessionResult[] {
  if (!Array.isArray(value)) return [];
  const list: SessionResult[] = [];
  for (const raw of value as Partial<SessionResult>[]) {
    if (!raw || typeof raw.key !== "string" || typeof raw.at !== "string" || !Number.isFinite(Date.parse(raw.at))) continue;
    if (!RESULT_AREAS.includes(raw.area as ResultArea) || typeof raw.activity !== "string") continue;
    list.push({ key: raw.key, at: raw.at, area: raw.area as ResultArea, activity: raw.activity.slice(0, 60), correct: count(raw.correct), total: count(raw.total) });
  }
  return list.sort((a, b) => a.at.localeCompare(b.at)).slice(-RESULT_LIMIT);
}

export const addResult = (list: SessionResult[], result: SessionResult) =>
  normalizeResults([...list.filter((item) => item.key !== result.key), result]);

export interface Period {
  sessions: number;
  correct: number;
  total: number;
}

export interface Trend {
  area: ResultArea;
  activity: string;
  /** The last 4 weeks. */
  now: Period;
  /** The 4 weeks before that. */
  before: Period;
  /** The latest sessions, oldest first. */
  latest: SessionResult[];
}

const sum = (list: SessionResult[]): Period => ({
  sessions: list.length,
  correct: list.reduce((n, item) => n + item.correct, 0),
  total: list.reduce((n, item) => n + item.total, 0),
});

export function trends(results: SessionResult[], now: Date): Trend[] {
  const groups = new Map<string, SessionResult[]>();
  for (const item of results) {
    const id = `${item.area}|${item.activity}`;
    groups.set(id, [...(groups.get(id) ?? []), item]);
  }
  const age = (item: SessionResult) => (now.getTime() - Date.parse(item.at)) / DAY_MS;
  return [...groups.values()]
    .map((list) => ({
      area: list[0].area,
      activity: list[0].activity,
      now: sum(list.filter((item) => age(item) < 28)),
      before: sum(list.filter((item) => age(item) >= 28 && age(item) < 56)),
      latest: list.slice(-8),
    }))
    .sort((a, b) => RESULT_AREAS.indexOf(a.area) - RESULT_AREAS.indexOf(b.area) || a.activity.localeCompare(b.activity));
}

/** Share right, 0 to 100, for a bar. Null for areas that are not a right-or-wrong share, or with no questions. */
export function shareRight(area: ResultArea, { correct, total }: Period): number | null {
  if (area === "ideas" || area === "focus" || !total) return null;
  return Math.min(100, Math.round((correct / total) * 100));
}

/** One session or period in words. Null when there is nothing to say. */
export function describe(area: ResultArea, { sessions, correct, total }: Period): string | null {
  if (!sessions) return null;
  const rounds = `${sessions} ${sessions === 1 ? "session" : "sessions"}`;
  if (area === "ideas") return `${Math.round(correct / sessions)} ideas per round · ${rounds}`;
  if (area === "focus") return `${correct} minutes, ${total} distractions · ${rounds}`;
  if (!total) return rounds;
  return `${Math.round((correct / total) * 100)}% right (${correct} of ${total}) · ${rounds}`;
}
