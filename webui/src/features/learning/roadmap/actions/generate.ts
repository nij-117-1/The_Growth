/**
 * Server Action for the roadmap preview. Validates the request, then asks the
 * signed-in user's model for the expert persona and the main topics. Nothing is
 * persisted here; the client previews the result before creating a roadmap.
 */
"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { safeParse } from "@/lib/validate";
import { ActionResult, RoadmapRequest, RoadmapRequestSchema, RoadmapResponse } from "../types";
import { generateRoadmapData } from "../lib/generate";
import { failure } from "../lib/result";

export async function generateRoadmapAction(input: RoadmapRequest): Promise<ActionResult<RoadmapResponse>> {
  await validateIdentity();
  try {
    const payload = safeParse(RoadmapRequestSchema, input, "Invalid roadmap request");
    return { ok: true, data: await generateRoadmapData(payload) };
  } catch (error) {
    return failure(error, "Could not generate main points. Try again.");
  }
}
