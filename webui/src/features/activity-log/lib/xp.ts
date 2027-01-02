/**
 * Every XP and level number lives here. XP is calculated from the log when read, never stored.
 * Rules: docs/GAME_RULES.md, "XP". Days before RULES_V2_FROM keep the old rules, so no one loses XP.
 */
import { AREAS, type ActivityEntry, type Area, type Difficulty, type Proof } from "../types";
import { oldestFirst } from "./entries";

/** Days from this date use the v2 rules. Older days keep the old rules. */
export const RULES_V2_FROM = "2027-01-02";

/** Old rules, for days before RULES_V2_FROM. */
export const XP: Record<Proof, number> = { measured: 30, session: 20, self: 5 };
export const SELF_XP_PER_DAY = 30;

/** v2: finished practice earns this, scored or not. Scored practice adds a bonus on top. */
export const WORK_XP = 20;
/** v2: the same app and label earns full XP for this many entries a day. Later ones earn 0. */
export const REPEAT_FULL_XP = 3;
/** v2: a missing difficulty counts as Normal. */
export const DEFAULT_DIFFICULTY: Difficulty = 2;

/** v2 bonus by difficulty: [Partly (40 to 69%), Good (70% or more)]. Under 40% the bonus is 0. */
const BONUS: Record<Difficulty, readonly [number, number]> = {
  1: [3, 5],
  2: [5, 10],
  3: [13, 25],
  4: [20, 40],
};

/** Total XP needed to reach a level. Level 1 starts at 0, level 2 at 100. */
export const xpForLevel = (level: number) => 50 * level * (level - 1);

export function levelFor(xp: number) {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level += 1;
  return { level, into: xp - xpForLevel(level), needed: xpForLevel(level + 1) - xpForLevel(level) };
}

/** The bonus for a scored entry under v2. Help halves it once and removes it from two uses on. */
export function bonusFor(entry: Pick<ActivityEntry, "correct" | "total" | "difficulty" | "help">): number {
  if (entry.correct === undefined || !entry.total) return 0;
  const ratio = Math.min(entry.correct, entry.total) / entry.total;
  if (ratio < 0.4) return 0;
  const [partly, good] = BONUS[entry.difficulty ?? DEFAULT_DIFFICULTY];
  const bonus = ratio < 0.7 ? partly : good;
  const help = entry.help ?? 0;
  if (help === 1) return Math.floor(bonus / 2);
  if (help >= 2) return 0;
  return bonus;
}

/** XP for one entry under the old rules. `selfUsed` tracks the day's ticks. */
function legacyXp(entry: ActivityEntry, selfUsed: Map<string, number>): number {
  if (entry.proof !== "self") return XP[entry.proof];
  return takeSelf(entry, selfUsed, XP.self);
}

/** A tick gets `want` XP, less what is left of the day's cap. */
function takeSelf(entry: ActivityEntry, selfUsed: Map<string, number>, want: number): number {
  const used = selfUsed.get(entry.day) ?? 0;
  const xp = Math.min(want, SELF_XP_PER_DAY - used);
  selfUsed.set(entry.day, used + xp);
  return xp;
}

/** XP for one entry under the v2 rules. */
function v2Xp(entry: ActivityEntry, selfUsed: Map<string, number>, repeats: Map<string, number>): number {
  if (entry.proof === "self") return takeSelf(entry, selfUsed, XP.self);
  // Apps in one cap group (such as the three logic games) share the count. Others count per source and label.
  const key = `${entry.day}|${entry.capGroup ? `group:${entry.capGroup}` : `${entry.source}|${entry.label}`}`;
  const seen = (repeats.get(key) ?? 0) + 1;
  repeats.set(key, seen);
  if (seen > REPEAT_FULL_XP) return 0;
  if (entry.proof === "session") return WORK_XP;
  return WORK_XP + bonusFor(entry);
}

export function score(log: readonly ActivityEntry[]) {
  const selfUsed = new Map<string, number>();
  const repeats = new Map<string, number>();
  const areas = Object.fromEntries(AREAS.map((area) => [area, 0])) as Record<Area, number>;
  let total = 0;
  for (const entry of [...log].sort(oldestFirst)) {
    let xp: number;
    if (entry.scored === false) xp = 0;
    else if (entry.day < RULES_V2_FROM) xp = legacyXp(entry, selfUsed);
    else xp = v2Xp(entry, selfUsed, repeats);
    areas[entry.area] += xp;
    total += xp;
  }
  // Each area has its own level, on the same curve as the overall level.
  const areaLevels = Object.fromEntries(AREAS.map((area) => [area, levelFor(areas[area]).level])) as Record<Area, number>;
  return { total, areas, areaLevels, ...levelFor(total) };
}
