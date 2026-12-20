// src/features/learning/resource-suggestor/lib/refinements.ts
/**
 * Refine controls for the Resource Suggestor. Each one adds a single constraint
 * line to "Additional preferences" for one run. The generation prompt itself
 * is unchanged. Safe to import from client and server code (no server-only deps).
 */
import type { RefinementId } from "../types";

export const REFINEMENTS: Record<RefinementId, { label: string; constraint: string }> = {
  more_videos: {
    label: "More videos",
    constraint: "Constraint for this run: prefer video resources (YouTube or video courses) for at least half of the list.",
  },
  more_free: {
    label: "More free",
    constraint: "Constraint for this run: use only resources that are free to access, and say so in access_info.",
  },
  shorter_path: {
    label: "Shorter path",
    constraint: "Constraint for this run: keep the path short. Pick only the fewest resources that still cover the topic, and say the total time in next_steps.",
  },
};
