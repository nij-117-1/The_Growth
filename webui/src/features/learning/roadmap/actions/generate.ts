// src/features/learning/roadmap/actions/generate.ts
/**
 * Server Action for the roadmap preview. Validates the request, then asks the
 * signed-in user's model for the expert persona and the main topics. Nothing is
 * persisted here; the client previews the result before creating a roadmap.
 */
"use server";

import { safeParse } from "@/lib/validate";
import {
  RoadmapRequest,
  RoadmapRequestSchema,
  RoadmapResponse,
} from "../types";
import { generateRoadmapData } from "../lib/generate";

export async function generateRoadmapAction(input: RoadmapRequest): Promise<RoadmapResponse> {
  const payload = safeParse(RoadmapRequestSchema, input, "Invalid roadmap request");
  return generateRoadmapData(payload);
}
