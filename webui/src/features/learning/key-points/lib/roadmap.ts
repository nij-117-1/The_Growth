// src/features/learning/key-points/lib/roadmap.ts
/** Pure helpers for the Key Points roadmap: saved-shape check and plain-text copy. */
import type { KeyPointsState } from "../types";

/** Drafts saved by the old one-shot roadmap have a different shape. Ignore them. */
export function isRoadmapState(value: unknown): value is KeyPointsState {
  if (!value || typeof value !== "object") return false;
  const state = value as Partial<KeyPointsState>;
  return (
    typeof state.topic === "string" &&
    Array.isArray(state.knowledge_roadmap) &&
    state.knowledge_roadmap.every((item) => typeof item?.main_point === "string")
  );
}

/** How far the learner has got through the map. `nextIndex` is the first point not yet understood. */
export interface RoadmapProgress {
  understood: number;
  total: number;
  nextIndex: number | null;
}

export function roadmapProgress(points: { understood?: boolean }[]): RoadmapProgress {
  const nextIndex = points.findIndex((point) => !point.understood);
  return {
    understood: points.filter((point) => point.understood).length,
    total: points.length,
    nextIndex: nextIndex === -1 ? null : nextIndex,
  };
}

/** Point indexes split into those still to learn and those ticked, each kept in roadmap order. */
export function splitByUnderstood(points: { understood?: boolean }[]): { open: number[]; done: number[] } {
  const open: number[] = [];
  const done: number[] = [];
  points.forEach((point, index) => (point.understood ? done : open).push(index));
  return { open, done };
}

/** Plain-text copy of the roadmap, including any details the learner has opened. */
export function roadmapToMarkdown(state: KeyPointsState): string {
  const points = state.knowledge_roadmap
    .map((point, i) => {
      const lines = [`### ${i + 1}. ${point.concept}`, "", point.main_point];
      if (point.detail) {
        lines.push("", point.detail.detailed_explanation, "", `**Practical example:** ${point.detail.practical_example}`);
      }
      return lines.join("\n");
    })
    .join("\n\n");
  return `## Summary\n\n${state.summary}\n\n## Main points\n\n${points}\n`;
}
