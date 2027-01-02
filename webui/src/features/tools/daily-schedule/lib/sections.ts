// src/features/tools/daily-schedule/lib/sections.ts
/**
 * Sections: the parts of the day tasks are grouped under on Today. Pure and client-safe.
 * A task holds the id of its section, or null for "Anytime". A section that was deleted
 * leaves its tasks on "Anytime" rather than breaking the list.
 */
import type { Habit, Section } from "../types";

export const MAX_SECTIONS = 12;
export const SECTION_NAME_MAX = 30;
const SECTION_ID_MAX = 64;

export const DEFAULT_SECTIONS: Section[] = [
  { id: "morning", name: "Morning" },
  { id: "afternoon", name: "Afternoon" },
  { id: "evening", name: "Evening" },
];

/** The default section for a time of day: before noon, before 5 pm, or evening. Null for "any time". */
export function sectionForTime(time: string | null, sections: Section[]): string | null {
  if (time === null) return null;
  const hour = Number(time.slice(0, 2));
  const wanted = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  return sections.some((section) => section.id === wanted) ? wanted : null;
}

/** The section id if that section still exists, otherwise null (Anytime). */
export function resolveSectionId(sectionId: string | null, sections: Section[]): string | null {
  return sectionId !== null && sections.some((section) => section.id === sectionId) ? sectionId : null;
}

/** Reads stored sections, dropping anything malformed, duplicate, or over the limit. */
export function normalizeSections(raw: unknown): Section[] {
  if (!Array.isArray(raw)) return DEFAULT_SECTIONS.map((section) => ({ ...section }));
  const seen = new Set<string>();
  const out: Section[] = [];
  for (const item of raw) {
    if (typeof item !== "object" || item === null) continue;
    const { id, name } = item as Record<string, unknown>;
    if (typeof id !== "string" || id.length === 0 || id.length > SECTION_ID_MAX || seen.has(id)) continue;
    if (typeof name !== "string" || !name.trim()) continue;
    seen.add(id);
    out.push({ id, name: name.trim().slice(0, SECTION_NAME_MAX) });
    if (out.length === MAX_SECTIONS) break;
  }
  return out;
}

export interface SectionGroup {
  /** null for "Anytime". */
  id: string | null;
  name: string;
  habits: Habit[];
}

/**
 * Splits tasks into the sections, in section order, skipping empty ones. Tasks with no section
 * (or one that was deleted) go last under "Anytime". Inside a group, the order is kept.
 */
export function groupBySection(habits: Habit[], sections: Section[]): SectionGroup[] {
  const groups: SectionGroup[] = [];
  for (const section of sections) {
    const inSection = habits.filter((habit) => resolveSectionId(habit.sectionId ?? null, sections) === section.id);
    if (inSection.length > 0) groups.push({ id: section.id, name: section.name, habits: inSection });
  }
  const anytime = habits.filter((habit) => resolveSectionId(habit.sectionId ?? null, sections) === null);
  if (anytime.length > 0) groups.push({ id: null, name: "Anytime", habits: anytime });
  return groups;
}
