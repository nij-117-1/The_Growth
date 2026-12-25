/** Pure rules for technique progress and unlocking. No server imports. */
import { isValidDay } from "../../practice-log/lib/dates";
import type { Curriculum, TechniqueProgress, TechniqueStatus, TechniqueView } from "../types";

export type ProgressMap = Record<string, TechniqueProgress>;

/** Reads stored progress defensively. Unknown technique ids are kept, so nothing is lost. */
export function normalizeProgress(raw: unknown): ProgressMap {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const entries = Object.entries(raw).flatMap(([id, value]): [string, TechniqueProgress][] => {
    if (!/^[a-z0-9-]{1,80}$/.test(id) || !value || typeof value !== "object") return [];
    const v = value as Record<string, unknown>;
    const times = typeof v.timesDrilled === "number" && Number.isFinite(v.timesDrilled) ? v.timesDrilled : 0;
    const progress: TechniqueProgress = { timesDrilled: Math.max(0, Math.floor(times)) };
    if (typeof v.passedAt === "string" && v.passedAt) progress.passedAt = v.passedAt.slice(0, 40);
    if (isValidDay(v.lastDrilledOn)) progress.lastDrilledOn = v.lastDrilledOn;
    return [[id, progress]];
  });
  return Object.fromEntries(entries);
}

/**
 * Every technique in teaching order with its status. A pass only counts while all requirements
 * count as passed, so unpassing one locks its dependants (their stored pass is kept).
 */
export function buildTechniqueViews(curriculum: Curriculum, progress: ProgressMap): TechniqueView[] {
  const byId = new Map(curriculum.techniques.map((t) => [t.id, t]));
  const memo = new Map<string, boolean>();
  const open = (id: string): boolean => (byId.get(id)?.requires ?? []).every(passed);
  const passed = (id: string): boolean => {
    const known = memo.get(id);
    if (known !== undefined) return known;
    memo.set(id, false); // guards against a requirement cycle
    const result = byId.has(id) && !!progress[id]?.passedAt && open(id);
    memo.set(id, result);
    return result;
  };
  return curriculum.techniques.map((t) => {
    const own = progress[t.id] ?? { timesDrilled: 0 };
    const status: TechniqueStatus = !open(t.id) ? "locked" : passed(t.id) ? "passed" : own.timesDrilled > 0 ? "drilling" : "ready";
    return { ...t, status, progress: { ...own } };
  });
}

export type SetPassedOutcome = { ok: true; progress: ProgressMap } | { ok: false; error: string };

export function setPassed(
  curriculum: Curriculum,
  progress: ProgressMap,
  techniqueId: string,
  passed: boolean,
  nowIso: string,
): SetPassedOutcome {
  const view = buildTechniqueViews(curriculum, progress).find((t) => t.id === techniqueId);
  if (!view) return { ok: false, error: "That technique does not exist." };
  const current = progress[view.id] ?? { timesDrilled: 0 };
  if (passed) {
    if (view.status === "locked") return { ok: false, error: "This technique is still locked. Pass what it builds on first." };
    if (!current.passedAt && current.timesDrilled < 1) return { ok: false, error: "Drill it in at least one finished session before passing it." };
    return { ok: true, progress: { ...progress, [view.id]: { ...current, passedAt: current.passedAt ?? nowIso } } };
  }
  const { passedAt: _passedAt, ...rest } = current;
  void _passedAt;
  return { ok: true, progress: { ...progress, [view.id]: rest } };
}

/** Counts one drill for each technique id (once per id). */
export function recordDrill(progress: ProgressMap, techniqueIds: readonly string[], day: string): ProgressMap {
  const next: ProgressMap = { ...progress };
  for (const id of new Set(techniqueIds)) {
    const current = next[id] ?? { timesDrilled: 0 };
    next[id] = { ...current, timesDrilled: current.timesDrilled + 1, lastDrilledOn: day };
  }
  return next;
}
