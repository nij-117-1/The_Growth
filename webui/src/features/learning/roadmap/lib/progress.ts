// src/features/learning/roadmap/lib/progress.ts
/**
 * Progress calculation for a roadmap: every point at every depth counts equally
 * toward the completion percentage.
 */
import { Roadmap } from "../types";
import { flattenNodes } from "./tree";

export interface RoadmapProgress {
  done: number;
  total: number;
  percent: number;
}

export function computeProgress(roadmap: Roadmap): RoadmapProgress {
  const nodes = flattenNodes(roadmap.main_topics);
  const total = nodes.length;
  const done = nodes.filter((node) => node.done).length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return { done, total, percent };
}
