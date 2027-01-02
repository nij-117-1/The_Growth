/**
 * Which skill and subskill a session is for. A session with no place is General. Pure and client-safe.
 * The server checks that a place is the person's own before it is saved (place-check.ts).
 */

import type { SubskillLevel } from "@/features/user-data/lib/skill-index";

export interface SessionPlace {
  skillId: string;
  /** Null when the session is for the whole skill. */
  subskillId: string | null;
}

export interface PlaceSubskill {
  id: string;
  name: string;
  archived: boolean;
  /** The subskill's level, when one is set. */
  level?: SubskillLevel;
}

/** One skill and its subskills, for labels and the place picker. */
export interface PlaceOption {
  skillId: string;
  name: string;
  subskills: PlaceSubskill[];
}

/** A stable key for a place, for lookups such as saved settings. */
export const placeKey = (place: SessionPlace | null | undefined): string =>
  place ? `${place.skillId}|${place.subskillId ?? ""}` : "general";

/** The name of a place, such as "Python · Decorators". A skill that is gone reads as "Removed skill". */
export function placeLabel(place: SessionPlace | null | undefined, options: readonly PlaceOption[]): string {
  if (!place) return "General";
  const skill = options.find((item) => item.skillId === place.skillId);
  if (!skill) return "Removed skill";
  if (!place.subskillId) return skill.name;
  const subskill = skill.subskills.find((item) => item.id === place.subskillId);
  return subskill ? `${skill.name} · ${subskill.name}` : skill.name;
}

/** The subskill's name when the place has one, otherwise the skill's. Used as a topic by default. */
export function placeSubskillName(place: SessionPlace | null | undefined, options: readonly PlaceOption[]): string {
  if (!place?.subskillId) return "";
  const skill = options.find((item) => item.skillId === place.skillId);
  return skill?.subskills.find((item) => item.id === place.subskillId)?.name ?? "";
}

/** The level of the place's subskill, or undefined when there is none. */
export function placeLevel(place: SessionPlace | null | undefined, options: readonly PlaceOption[]): SubskillLevel | undefined {
  if (!place?.subskillId) return undefined;
  const skill = options.find((item) => item.skillId === place.skillId);
  return skill?.subskills.find((item) => item.id === place.subskillId)?.level;
}

/** The value a picker option carries: "general", "skill:<id>" or "sub:<skillId>:<subskillId>". */
export function placeValue(place: SessionPlace | null | undefined): string {
  if (!place) return "general";
  return place.subskillId ? `sub:${place.skillId}:${place.subskillId}` : `skill:${place.skillId}`;
}

/** The place a picker value means. Undefined when the value is not one of ours. */
export function parsePlaceValue(value: string): SessionPlace | null | undefined {
  if (value === "general") return null;
  if (value.startsWith("skill:")) {
    const skillId = value.slice("skill:".length);
    return skillId ? { skillId, subskillId: null } : undefined;
  }
  if (value.startsWith("sub:")) {
    const [skillId, subskillId] = value.slice("sub:".length).split(":");
    return skillId && subskillId ? { skillId, subskillId } : undefined;
  }
  return undefined;
}

/** The value of the "show" filter that shows every session. */
export const PLACE_FILTER_ALL = "all";

/**
 * Whether a session belongs to a filter value. "all" shows everything, "general" the sessions with no
 * skill, "skill:<id>" the whole skill with all its subskills, and "sub:<skillId>:<subskillId>" one subskill.
 */
export function placeMatchesFilter(place: SessionPlace | null | undefined, filter: string): boolean {
  if (filter === PLACE_FILTER_ALL) return true;
  if (filter === "general") return !place;
  if (filter.startsWith("skill:")) return place?.skillId === filter.slice("skill:".length);
  const parsed = parsePlaceValue(filter);
  if (!parsed || !place) return false;
  return place.skillId === parsed.skillId && place.subskillId === parsed.subskillId;
}

