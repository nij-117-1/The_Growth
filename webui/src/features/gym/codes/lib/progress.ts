/** Level and first-check results per code. Pure. */
import { CODE_KINDS, MAX_LEVEL, type CodeKind, type Level } from "./ciphers";

export interface KindStats {
  tried: number;
  identified: number;
  solved: number;
}

export interface CodeProgress {
  level: Level;
  /** Clean solves in a row at this level. */
  streak: number;
  kinds: Partial<Record<CodeKind, KindStats>>;
  /** Cases already counted, newest last. */
  done: string[];
}

export interface Outcome {
  id: string;
  kind: CodeKind;
  level: Level;
  identified: boolean;
  solved: boolean;
  hints: number;
}

const DONE_LIMIT = 200;
const count = (value: unknown) => (typeof value === "number" && value > 0 ? Math.floor(value) : 0);

export function normalizeProgress(value: unknown): CodeProgress {
  const raw = (value && typeof value === "object" ? value : {}) as Partial<CodeProgress>;
  const kinds: CodeProgress["kinds"] = {};
  for (const kind of CODE_KINDS) {
    const stats = raw.kinds?.[kind];
    if (stats) kinds[kind] = { tried: count(stats.tried), identified: count(stats.identified), solved: count(stats.solved) };
  }
  return {
    level: Math.min(MAX_LEVEL, Math.max(1, count(raw.level))) as Level,
    streak: Math.min(1, count(raw.streak)),
    kinds,
    done: Array.isArray(raw.done) ? raw.done.filter((id) => typeof id === "string").slice(-DONE_LIMIT) : [],
  };
}

/**
 * Counts a case once. Two clean solves in a row (right code, right message, at most one hint) move
 * up a level, and a missed message moves down. Cases from another level do not move it.
 */
export function record(progress: CodeProgress, outcome: Outcome): CodeProgress {
  if (progress.done.includes(outcome.id)) return progress;
  const old = progress.kinds[outcome.kind] ?? { tried: 0, identified: 0, solved: 0 };
  let { level, streak } = progress;
  if (outcome.level === level) {
    const clean = outcome.solved && outcome.identified && outcome.hints <= 1;
    if (clean && streak >= 1 && level < MAX_LEVEL) [level, streak] = [(level + 1) as Level, 0];
    else if (clean) streak = 1;
    else [level, streak] = [outcome.solved ? level : (Math.max(1, level - 1) as Level), 0];
  }
  return {
    level,
    streak,
    kinds: {
      ...progress.kinds,
      [outcome.kind]: {
        tried: old.tried + 1,
        identified: old.identified + (outcome.identified ? 1 : 0),
        solved: old.solved + (outcome.solved ? 1 : 0),
      },
    },
    done: [...progress.done, outcome.id].slice(-DONE_LIMIT),
  };
}
