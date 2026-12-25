/** Pure rules for the practice log: what counts as practice outside saved exercises. */

export const PRACTICE_KINDS = ["think", "memory", "check", "studio"] as const;
export type PracticeKind = (typeof PRACTICE_KINDS)[number];

export interface PracticeEntry {
  /** ISO time, set on the server. */
  at: string;
  kind: PracticeKind;
  /** What was trained, for example "focus", "maths", "words", "palace". */
  activity: string;
  correct: number;
  total: number;
  /** Time spent answering, or null when it was not timed. */
  ms: number | null;
}

export const LOG_LIMIT = 5000;
const MAX_MS = 3_600_000;

const count = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(1000, Math.max(0, Math.floor(value))) : 0;

/** Keeps well-formed entries, oldest first, capped to the newest LOG_LIMIT. */
export function normalizeLog(value: unknown): PracticeEntry[] {
  if (!Array.isArray(value)) return [];
  const entries: PracticeEntry[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const raw = item as Record<string, unknown>;
    if (typeof raw.at !== "string" || !Number.isFinite(Date.parse(raw.at))) continue;
    if (!PRACTICE_KINDS.includes(raw.kind as PracticeKind) || typeof raw.activity !== "string") continue;
    const total = count(raw.total);
    entries.push({
      at: raw.at,
      kind: raw.kind as PracticeKind,
      activity: raw.activity.slice(0, 40),
      correct: Math.min(total, count(raw.correct)),
      total,
      ms: typeof raw.ms === "number" && Number.isFinite(raw.ms) && raw.ms > 0 ? Math.min(MAX_MS, Math.round(raw.ms)) : null,
    });
  }
  return entries.sort((a, b) => a.at.localeCompare(b.at)).slice(-LOG_LIMIT);
}
