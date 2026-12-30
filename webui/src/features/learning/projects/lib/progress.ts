// src/features/learning/projects/lib/progress.ts
/**
 * Counts and the "pick up next" choice for the My Projects summary. Pure, so it
 * can be tested without React.
 */
import type { ProjectStatus } from "../types";

export interface ProjectProgress {
  total: number;
  done: number;
  inProgress: number;
  notStarted: number;
  /** Share of projects that are done, 0 to 100, rounded. */
  percent: number;
}

/** Counts by status. A project with no known status counts as not started. */
export function projectProgress(projects: ReadonlyArray<{ status: ProjectStatus }>): ProjectProgress {
  let done = 0;
  let inProgress = 0;
  for (const project of projects) {
    if (project.status === "done") done += 1;
    else if (project.status === "in_progress") inProgress += 1;
  }
  const total = projects.length;
  return {
    total,
    done,
    inProgress,
    notStarted: total - done - inProgress,
    percent: total === 0 ? 0 : Math.round((done / total) * 100),
  };
}

/**
 * The project to pick up next: the newest one in progress, otherwise the newest
 * one not started. Null when nothing is left to do.
 */
export function nextUpProject<T extends { status: ProjectStatus; createdAt: string }>(
  projects: ReadonlyArray<T>,
): T | null {
  const newest = (list: T[]): T | null =>
    list.reduce<T | null>((best, item) => (best === null || item.createdAt > best.createdAt ? item : best), null);
  const inProgress = newest(projects.filter((project) => project.status === "in_progress"));
  if (inProgress) return inProgress;
  return newest(projects.filter((project) => project.status !== "done"));
}
