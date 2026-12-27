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
