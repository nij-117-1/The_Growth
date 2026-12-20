// src/features/learning/skill-architect/lib/skill-ids.ts
/**
 * Stable ids for root skills. Progress is keyed by id, so a skill that the model
 * renames keeps its done state. Pure functions, no storage.
 *
 * Matching when a tree is rewritten (AI update or regenerate):
 *   1. same normalised name, preferring the same level;
 *   2. otherwise the unclaimed skill at the same level and position;
 *   3. otherwise a new id.
 */
import type { SkillArchitectTree, StoredSkillTreeLevel } from "../types";

/** Lower-cases, strips accents and ASCII punctuation, and collapses spaces, so cosmetic edits still match. */
export function normaliseSkillName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[.,;:!?"'`()[\]{}\-_/\\&*]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function newSkillId(): string {
  return crypto.randomUUID();
}

/**
 * Gives every root skill an id. Existing ids are kept, and missing or duplicate ids
 * get a fresh one. Length is aligned to root_skills.
 */
export function ensureSkillIds(levels: StoredSkillTreeLevel[]): StoredSkillTreeLevel[] {
  const seen = new Set<string>();
  return levels.map((level) => ({
    ...level,
    root_skill_ids: level.root_skills.map((_, position) => {
      const existing = level.root_skill_ids?.[position];
      if (existing && existing.trim() !== "" && !seen.has(existing)) {
        seen.add(existing);
        return existing;
      }
      const fresh = newSkillId();
      seen.add(fresh);
      return fresh;
    }),
  }));
}

/** Every skill id in the tree, in order. Assumes ids were filled by ensureSkillIds. */
export function allSkillIds(levels: StoredSkillTreeLevel[]): string[] {
  return levels.flatMap((level) => level.root_skill_ids ?? []);
}

/** Finds the id for a skill name in a tree, matching normalised names. Undefined when absent. */
export function idForName(levels: StoredSkillTreeLevel[], name: string): string | undefined {
  const key = normaliseSkillName(name);
  for (const level of levels) {
    const index = level.root_skills.findIndex((skill) => normaliseSkillName(skill) === key);
    if (index !== -1) return level.root_skill_ids?.[index];
  }
  return undefined;
}

/**
 * Brings a stored tree up to date on read: fills in ids and turns any old name-based
 * completed entries into ids. Entries that match no skill are dropped.
 */
export function normalizeTree(tree: SkillArchitectTree): SkillArchitectTree {
  const levels = ensureSkillIds(tree.response.skill_tree_levels);
  const ids = new Set(allSkillIds(levels));
  const completed: string[] = [];
  for (const entry of tree.completed_skills) {
    const id = ids.has(entry) ? entry : idForName(levels, entry);
    if (id && !completed.includes(id)) completed.push(id);
  }
  return {
    ...tree,
    response: { ...tree.response, skill_tree_levels: levels },
    completed_skills: completed,
  };
}

interface Slot {
  id: string;
  key: string;
  level: number;
  position: number;
}

/**
 * Gives `newLevels` ids, reusing the id of each matched old skill, so the old id still
 * refers to the same skill after a rename. Old ids with no match are gone from the
 * result, and their progress is dropped by keepKnownIds.
 */
export function carrySkillIds(
  oldLevels: StoredSkillTreeLevel[],
  newLevels: StoredSkillTreeLevel[],
): StoredSkillTreeLevel[] {
  const oldSlots: Slot[] = [];
  ensureSkillIds(oldLevels).forEach((level, levelIndex) =>
    level.root_skills.forEach((name, position) =>
      oldSlots.push({
        id: level.root_skill_ids?.[position] ?? "",
        key: normaliseSkillName(name),
        level: levelIndex,
        position,
      }),
    ),
  );

  const claimed = new Set<number>();
  const assigned = newLevels.map((level) => level.root_skills.map(() => ""));

  // Pass 1: normalised name. Prefer a match on the same level.
  newLevels.forEach((level, levelIndex) =>
    level.root_skills.forEach((name, position) => {
      const key = normaliseSkillName(name);
      let best = -1;
      oldSlots.forEach((slot, slotIndex) => {
        if (claimed.has(slotIndex) || slot.key !== key) return;
        if (best === -1 || (slot.level === levelIndex && oldSlots[best].level !== levelIndex)) {
          best = slotIndex;
        }
      });
      if (best !== -1) {
        claimed.add(best);
        assigned[levelIndex][position] = oldSlots[best].id;
      }
    }),
  );

  // Pass 2: same level and position, for skills that were renamed.
  newLevels.forEach((level, levelIndex) =>
    level.root_skills.forEach((_, position) => {
      if (assigned[levelIndex][position] !== "") return;
      const slotIndex = oldSlots.findIndex(
        (slot, index) => !claimed.has(index) && slot.level === levelIndex && slot.position === position,
      );
      if (slotIndex !== -1) {
        claimed.add(slotIndex);
        assigned[levelIndex][position] = oldSlots[slotIndex].id;
      }
    }),
  );

  // Anything still unassigned is a new skill. Ids stay unique within the tree.
  const used = new Set<string>();
  return newLevels.map((level, levelIndex) => ({
    ...level,
    root_skill_ids: level.root_skills.map((_, position) => {
      let id = assigned[levelIndex][position];
      if (id === "" || used.has(id)) id = newSkillId();
      used.add(id);
      return id;
    }),
  }));
}

/** Converts a list of skill names (as the model returns them) to ids in `levels`. */
export function namesToIds(names: string[], levels: StoredSkillTreeLevel[]): string[] {
  const out: string[] = [];
  for (const name of names) {
    const id = idForName(levels, name);
    if (id && !out.includes(id)) out.push(id);
  }
  return out;
}

/** Keeps only ids that are still root skills in `levels`, without duplicates. */
export function keepKnownIds(ids: string[], levels: StoredSkillTreeLevel[]): string[] {
  const known = new Set(allSkillIds(levels));
  return [...new Set(ids)].filter((id) => known.has(id));
}
