// src/features/learning/key-points/types.ts
import type { RoadmapPoint, RoadmapState } from "@/features/learning/explainer/types";

/** The saved roadmap, plus the learner's "I get this" ticks. Older saves have none. */
export interface KeyPointsState extends RoadmapState {
  knowledge_roadmap: (RoadmapPoint & { understood?: boolean })[];
}
