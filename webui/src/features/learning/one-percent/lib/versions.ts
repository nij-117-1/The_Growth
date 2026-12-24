// src/features/learning/one-percent/lib/versions.ts
/**
 * Pure plan-version logic: newest first, capped at MAX_VERSIONS, plus merging section
 * changes and detecting which sections differ. No storage and no clock (callers pass
 * `createdAt`), so it can be tested in plain Node.
 */
import {
  MAX_VERSIONS,
  PLAN_SECTION_IDS,
  type PlanBody,
  type PlanSectionId,
  type PlanSource,
  type PlanVersion,
} from "../types";

/** The current plan is the newest version. Null before the first plan is built. */
export function currentPlan(versions: readonly PlanVersion[]): PlanBody | null {
  return versions[0]?.sections ?? null;
}

/** Adds a version at the front and keeps only the newest MAX_VERSIONS. */
export function addVersion(versions: readonly PlanVersion[], version: PlanVersion): PlanVersion[] {
  return [version, ...versions].slice(0, MAX_VERSIONS);
}

export function findVersion(versions: readonly PlanVersion[], id: string): PlanVersion | null {
  return versions.find((version) => version.id === id) ?? null;
}

/** Trims every section so stored text never carries stray whitespace. */
export function trimSections(sections: PlanBody): PlanBody {
  const out = {} as PlanBody;
  for (const id of PLAN_SECTION_IDS) out[id] = sections[id].trim();
  return out;
}

export function makeVersion(id: string, sections: PlanBody, source: PlanSource, createdAt: string): PlanVersion {
  return { id, createdAt, source, sections: trimSections(sections) };
}

/** Returns a copy of `base` with only the given sections replaced. */
export function mergeSections(base: PlanBody, changes: Partial<PlanBody>): PlanBody {
  const out: PlanBody = { ...base };
  for (const id of PLAN_SECTION_IDS) {
    const next = changes[id];
    if (typeof next === "string") out[id] = next.trim();
  }
  return out;
}

/** The sections whose text differs from `before`. */
export function changedSections(before: PlanBody, after: Partial<PlanBody>): PlanSectionId[] {
  return PLAN_SECTION_IDS.filter((id) => {
    const next = after[id];
    return next !== undefined && next.trim() !== before[id].trim();
  });
}
