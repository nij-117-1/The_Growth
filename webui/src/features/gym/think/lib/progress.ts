/** Level and results per skill. Pure. These are practice levels, not an ability score. */
import { MAX_ANSWER_MS, SKILLS, TIMED_KINDS, type Skill, type TimedKind } from "./types";

export const MAX_LEVEL = 5;
const RECENT = 20;

export interface SkillProgress {
  level: number;
  /** Right answers in a row at this level. */
  streak: number;
  answered: number;
  /** Latest results, oldest first. */
  recent: boolean[];
  /** Times in ms of the latest right answers in Timed mode, per question kind. */
  times: Partial<Record<TimedKind, number[]>>;
}
export type Progress = Record<Skill, SkillProgress>;

const whole = (value: unknown, min: number, max: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.floor(value))) : min;

function normalizeTimes(value: unknown): SkillProgress["times"] {
  const source = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const times: SkillProgress["times"] = {};
  for (const kind of TIMED_KINDS) {
    const list = source[kind];
    if (!Array.isArray(list)) continue;
    const kept = list.filter((ms): ms is number => typeof ms === "number" && Number.isFinite(ms) && ms > 0 && ms <= MAX_ANSWER_MS);
    if (kept.length) times[kind] = kept.slice(-RECENT);
  }
  return times;
}

export function normalizeProgress(value: unknown): Progress {
  const source = (value && typeof value === "object" ? value : {}) as Record<string, Partial<SkillProgress> | undefined>;
  return Object.fromEntries(
    SKILLS.map((skill) => {
      const raw = source[skill] ?? {};
      return [
        skill,
        {
          level: whole(raw.level, 1, MAX_LEVEL),
          streak: whole(raw.streak, 0, 1),
          answered: whole(raw.answered, 0, Number.MAX_SAFE_INTEGER),
          recent: Array.isArray(raw.recent) ? raw.recent.filter((r) => typeof r === "boolean").slice(-RECENT) : [],
          times: normalizeTimes(raw.times),
        },
      ];
    }),
  ) as Progress;
}

/** Two right in a row moves up a level; one wrong moves down. Pass `timed` only for Timed mode answers. */
export function record(
  progress: Progress,
  skill: Skill,
  correct: boolean,
  timed?: { kind: TimedKind; ms: number },
): Progress {
  const old = progress[skill];
  const up = correct && old.streak >= 1;
  return {
    ...progress,
    [skill]: {
      level: whole(old.level + (up ? 1 : correct ? 0 : -1), 1, MAX_LEVEL),
      streak: correct && !up ? 1 : 0,
      answered: old.answered + 1,
      recent: [...old.recent, correct].slice(-RECENT),
      times:
        correct && timed
          ? { ...old.times, [timed.kind]: [...(old.times[timed.kind] ?? []), timed.ms].slice(-RECENT) }
          : old.times,
    },
  };
}

export const levelsOf = (progress: Progress) =>
  Object.fromEntries(SKILLS.map((skill) => [skill, progress[skill].level])) as Record<Skill, number>;

export function describeSkill({ level, recent, answered }: SkillProgress): string {
  if (!answered) return "Not tried yet";
  return `Level ${level} of ${MAX_LEVEL} · ${recent.filter(Boolean).length} of last ${recent.length} right`;
}
