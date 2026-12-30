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

/** The next open point with the context a person needs to act on it. */
export interface NextOpenNode {
  /** Ids from the main point down to this point (same as nextOpenPath). */
  path: string[];
  title: string;
  /** Title of the main point this point sits under; null when it is a main point itself. */
  mainTitle: string | null;
  /** The main point's milestone ("done when"), when the AI or the person set one. */
  milestone: string | null;
}

/** First open point in reading order, with its main point and milestone. Null when nothing is left. */
export function nextOpenNode(roadmap: Roadmap): NextOpenNode | null {
  for (const main of roadmap.main_topics) {
    const path = nextOpenPathUnder(main, [main.id]);
    if (!path) continue;
    const node = findByPath(roadmap.main_topics, path);
    if (!node) continue;
    const milestone = main.milestone?.trim() || null;
    return {
      path,
      title: node.title,
      mainTitle: path.length > 1 ? main.title : null,
      milestone,
    };
  }
  return null;
}

function nextOpenPathUnder(node: RoadmapSubtopic, prefix: string[]): string[] | null {
  if (!node.done) return prefix;
  for (const child of node.subtopics) {
    const found = nextOpenPathUnder(child, [...prefix, child.id]);
    if (found) return found;
  }
  return null;
}

function findByPath(nodes: RoadmapSubtopic[], path: string[]): RoadmapSubtopic | null {
  let level = nodes;
  let found: RoadmapSubtopic | null = null;
  for (const id of path) {
    found = level.find((node) => node.id === id) ?? null;
    if (!found) return null;
    level = found.subtopics;
  }
  return found;
}

/**
 * The one next step across all roadmaps: the most recently updated roadmap that still has an open point.
 * Used at the top of the list so the person sees what to do next without opening each roadmap.
 */
export function pickNextUp(roadmaps: Roadmap[]): { roadmap: Roadmap; next: NextOpenNode } | null {
  const ordered = [...roadmaps].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  for (const roadmap of ordered) {
    const next = nextOpenNode(roadmap);
    if (next) return { roadmap, next };
  }
  return null;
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
