/**
 * Pure rules for one skill's subskill list: add, rename, reorder, archive, focus, merge, remove,
 * set the stage by hand, and record a result. No I/O. Every change returns a new list or an error.
 * Ids never change, so renaming loses nothing.
 */
import { higherStage, moveStage, STAGES, type Attempt, type Stage } from "./stage";

export interface SubSkill {
  id: string;
  name: string;
  stage: Stage;
  /** The highest stage ever reached. Stays visible after a step down. */
  bestStage: Stage;
  /** True after the person set the stage by hand. Gives no XP and no trial credit. */
  stageSetByYou: boolean;
  archived: boolean;
  focus: boolean;
  /** Oldest first. Capped at HISTORY_MAX. */
  history: Attempt[];
  createdAt: string;
}

export const NAME_MAX = 60;
export const MAX_ACTIVE = 20;
export const MAX_FOCUS = 3;
export const HISTORY_MAX = 50;

export type Result<T = SubSkill[]> = { ok: true; list: T } | { ok: false; error: string };

const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });

export function cleanName(name: string): string {
  return name.replace(/\s+/g, " ").trim();
}

function validateName(list: readonly SubSkill[], name: string, exceptId?: string): string | null {
  const clean = cleanName(name);
  if (!clean) return "Give the subskill a name.";
  if (clean.length > NAME_MAX) return `Keep the name to ${NAME_MAX} characters.`;
  const taken = list.some((s) => s.id !== exceptId && s.name.toLowerCase() === clean.toLowerCase());
  if (taken) return "A subskill with this name already exists.";
  return null;
}

function replaceItem(list: readonly SubSkill[], id: string, change: (item: SubSkill) => SubSkill): SubSkill[] {
  return list.map((item) => (item.id === id ? change(item) : item));
}

const find = (list: readonly SubSkill[], id: string) => list.find((s) => s.id === id);

/** A new subskill at the given start stage. The caller supplies the id and the time. */
export function addSubSkill(
  list: readonly SubSkill[],
  input: { id: string; name: string; stage: Stage; now: string },
): Result {
  if (list.filter((s) => !s.archived).length >= MAX_ACTIVE) {
    return fail(`A skill can have up to ${MAX_ACTIVE} active subskills. Archive one first.`);
  }
  const error = validateName(list, input.name);
  if (error) return fail(error);
  if (find(list, input.id)) return fail("That id is already used.");
  const item: SubSkill = {
    id: input.id,
    name: cleanName(input.name),
    stage: input.stage,
    bestStage: input.stage,
    stageSetByYou: false,
    archived: false,
    focus: false,
    history: [],
    createdAt: input.now,
  };
  return { ok: true, list: [...list, item] };
}

/** Renaming keeps the id, the history and the stage. */
export function renameSubSkill(list: readonly SubSkill[], id: string, name: string): Result {
  if (!find(list, id)) return fail("Subskill not found.");
  const error = validateName(list, name, id);
  if (error) return fail(error);
  return { ok: true, list: replaceItem(list, id, (s) => ({ ...s, name: cleanName(name) })) };
}

/** Moves one subskill to a new position in the list. */
export function moveSubSkill(list: readonly SubSkill[], id: string, toIndex: number): Result {
  const from = list.findIndex((s) => s.id === id);
  if (from < 0) return fail("Subskill not found.");
  if (!Number.isInteger(toIndex) || toIndex < 0 || toIndex >= list.length) return fail("Position is out of range.");
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(toIndex, 0, item);
  return { ok: true, list: next };
}

/** Archive hides a subskill and clears its focus. Restoring brings it back with its history. */
export function setArchived(list: readonly SubSkill[], id: string, archived: boolean): Result {
  if (!find(list, id)) return fail("Subskill not found.");
  if (archived === false) {
    const active = list.filter((s) => !s.archived).length;
    if (active >= MAX_ACTIVE) return fail(`A skill can have up to ${MAX_ACTIVE} active subskills.`);
  }
  return { ok: true, list: replaceItem(list, id, (s) => ({ ...s, archived, focus: archived ? false : s.focus })) };
}

/** Up to MAX_FOCUS active subskills can be marked as focus. The daily plan prefers them. */
export function setFocus(list: readonly SubSkill[], id: string, on: boolean): Result {
  const item = find(list, id);
  if (!item) return fail("Subskill not found.");
  if (on && !item.archived && !item.focus && list.filter((s) => s.focus).length >= MAX_FOCUS) {
    return fail(`Choose up to ${MAX_FOCUS} focus subskills.`);
  }
  if (on && item.archived) return fail("Restore the subskill before you focus on it.");
  return { ok: true, list: replaceItem(list, id, (s) => ({ ...s, focus: on })) };
}

/** Only for a subskill with no results. Otherwise archive it. */
export function removeSubSkill(list: readonly SubSkill[], id: string): Result {
  const item = find(list, id);
  if (!item) return fail("Subskill not found.");
  if (item.history.length > 0) return fail("This subskill has results, so archive it instead.");
  return { ok: true, list: list.filter((s) => s.id !== id) };
}

/**
 * Folds `fromId` into `intoId`. Both histories are kept, oldest first. The kept subskill keeps its
 * name, id and current stage, and takes the higher best stage and focus from either.
 */
export function mergeSubSkills(list: readonly SubSkill[], fromId: string, intoId: string): Result {
  if (fromId === intoId) return fail("Pick two different subskills.");
  const from = find(list, fromId);
  const into = find(list, intoId);
  if (!from || !into) return fail("Subskill not found.");
  const history = [...into.history, ...from.history]
    .sort((a, b) => a.at.localeCompare(b.at))
    .slice(-HISTORY_MAX);
  const merged: SubSkill = {
    ...into,
    bestStage: higherStage(into.bestStage, from.bestStage),
    focus: into.focus || from.focus,
    history,
  };
  return { ok: true, list: list.filter((s) => s.id !== fromId).map((s) => (s.id === intoId ? merged : s)) };
}

/** The person sets the stage. Marked "set by you": no XP and no trial credit. */
export function setStageByHand(list: readonly SubSkill[], id: string, stage: Stage): Result {
  if (!find(list, id)) return fail("Subskill not found.");
  if (!STAGES.includes(stage)) return fail("Unknown stage.");
  return {
    ok: true,
    list: replaceItem(list, id, (s) => ({
      ...s,
      stage,
      stageSetByYou: true,
      bestStage: higherStage(s.bestStage, stage),
    })),
  };
}

/**
 * Adds a finished attempt and moves the stage by the rules in stage.ts. The attempt's stage must be
 * a real stage. Setting the stage by hand is cleared by the first recorded result.
 */
export function recordAttempt(list: readonly SubSkill[], id: string, attempt: Attempt): Result {
  const item = find(list, id);
  if (!item) return fail("Subskill not found.");
  if (!STAGES.includes(attempt.stage)) return fail("Unknown stage.");
  const history = [...item.history, attempt].slice(-HISTORY_MAX);
  const stage = moveStage(item.stage, history);
  return {
    ok: true,
    list: replaceItem(list, id, (s) => ({
      ...s,
      history,
      stage,
      bestStage: higherStage(s.bestStage, stage),
      stageSetByYou: false,
    })),
  };
}

/** The newest attempt, or null. */
export function lastAttempt(item: SubSkill): Attempt | null {
  return item.history[item.history.length - 1] ?? null;
}

/** Turns stored data back into a clean list. Damaged items are dropped, not shown. */
export function normalizeSubSkills(value: unknown): SubSkill[] {
  if (!Array.isArray(value)) return [];
  const out: SubSkill[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    if (typeof r.id !== "string" || !r.id || typeof r.name !== "string") continue;
    if (!STAGES.includes(r.stage as Stage) || !STAGES.includes(r.bestStage as Stage)) continue;
    const history = Array.isArray(r.history)
      ? (r.history.filter((h) => h && typeof h === "object" && STAGES.includes((h as Attempt).stage)) as Attempt[])
      : [];
    out.push({
      id: r.id,
      name: cleanName(r.name).slice(0, NAME_MAX),
      stage: r.stage as Stage,
      bestStage: higherStage(r.bestStage as Stage, r.stage as Stage),
      stageSetByYou: r.stageSetByYou === true,
      archived: r.archived === true,
      focus: r.focus === true && r.archived !== true,
      history: history.slice(-HISTORY_MAX),
      createdAt: typeof r.createdAt === "string" ? r.createdAt : "",
    });
  }
  return out;
}
