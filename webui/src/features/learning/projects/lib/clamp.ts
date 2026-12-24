// src/features/learning/projects/lib/clamp.ts
/**
 * Model output can be longer than the saved-project schema allows. Cut it down
 * before storing, so a saved project can always be edited and restored.
 */
import type { ProjectRecommendation } from "../types";

const TITLE_MAX = 200;
const DESCRIPTION_MAX = 2000;
const ITEM_MAX = 300;
const LIST_MAX = 50;
const HOURS_MAX = 10000;

const cut = (text: string, max: number) => (text.trim().length > max ? `${text.trim().slice(0, max - 1)}…` : text.trim());

const cutList = (items: string[]) =>
  items.map((item) => cut(item, ITEM_MAX)).filter(Boolean).slice(0, LIST_MAX);

export function clampProject<T extends ProjectRecommendation | (Omit<ProjectRecommendation, "estimated_hours"> & { estimated_hours?: number | null })>(
  project: T,
): T {
  const hours = project.estimated_hours;
  return {
    ...project,
    title: cut(project.title, TITLE_MAX),
    description: cut(project.description, DESCRIPTION_MAX),
    key_concepts: cutList(project.key_concepts),
    prerequisites: cutList(project.prerequisites),
    deliverables: cutList(project.deliverables),
    stretch_goals: cutList(project.stretch_goals),
    estimated_hours: typeof hours === "number" ? Math.min(HOURS_MAX, Math.max(1, Math.round(hours))) : hours,
  };
}
