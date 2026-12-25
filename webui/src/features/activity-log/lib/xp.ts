/** Every XP and level number lives here. XP is calculated from the log when read, never stored. */
import { AREAS, type ActivityEntry, type Area, type Proof } from "../types";
import { oldestFirst } from "./entries";

export const XP: Record<Proof, number> = { measured: 30, session: 20, self: 5 };
export const SELF_XP_PER_DAY = 30;

/** Total XP needed to reach a level. Level 1 starts at 0, level 2 at 100. */
export const xpForLevel = (level: number) => 50 * level * (level - 1);

export function levelFor(xp: number) {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level += 1;
  return { level, into: xp - xpForLevel(level), needed: xpForLevel(level + 1) - xpForLevel(level) };
}

export function score(log: readonly ActivityEntry[]) {
  const selfUsed = new Map<string, number>();
  const areas = Object.fromEntries(AREAS.map((area) => [area, 0])) as Record<Area, number>;
  let total = 0;
  for (const entry of [...log].sort(oldestFirst)) {
    let xp = XP[entry.proof];
    if (entry.proof === "self") {
      const used = selfUsed.get(entry.day) ?? 0;
      xp = Math.min(xp, SELF_XP_PER_DAY - used);
      selfUsed.set(entry.day, used + xp);
    }
    areas[entry.area] += xp;
    total += xp;
  }
  return { total, areas, ...levelFor(total) };
}
