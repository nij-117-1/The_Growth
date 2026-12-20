// src/features/learning/roadmap/lib/progress.ts
/**
 * Progress calculation for a roadmap: every point at every depth counts equally
 * toward the completion percentage.
 */
import { Roadmap, RoadmapSubtopic } from "../types";
import { flattenNodes } from "./tree";

/**
 * Title of the first point not yet done, in reading order (a point, then its subpoints).
 * Returns null when there is nothing left or the roadmap is empty.
 */
export function nextOpenTitle(roadmap: Roadmap): string | null {
  const visit = (nodes: RoadmapSubtopic[]): string | null => {
    for (const node of nodes) {
      if (!node.done) return node.title;
      const inner = visit(node.subtopics);
      if (inner) return inner;
    }
    return null;
  };
  return visit(roadmap.main_topics);
}

/**
 * Path of ids to the first point not yet done, in the same reading order as nextOpenTitle.
 * Used to scroll to and highlight the point. Null when nothing is left.
 */
export function nextOpenPath(roadmap: Roadmap): string[] | null {
  const visit = (nodes: RoadmapSubtopic[], prefix: string[]): string[] | null => {
    for (const node of nodes) {
      const path = [...prefix, node.id];
      if (!node.done) return path;
      const inner = visit(node.subtopics, path);
      if (inner) return inner;
    }
    return null;
  };
  return visit(roadmap.main_topics, []);
}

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
