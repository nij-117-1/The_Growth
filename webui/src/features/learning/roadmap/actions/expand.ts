// src/features/learning/roadmap/actions/expand.ts
/**
 * Server Action for POST /learning/roadmap/expand-topic.
 *
 * Loads the roadmap, deep-dives into one main point, writes the generated
 * subtopics + milestone into that point, persists the change, and returns the
 * updated main point so the client can merge it optimistically.
 */
"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import {
  ExpandTopicRequestSchema,
  RoadmapMainPoint,
} from "../types";
import { safeParse } from "@/lib/validate";
import { generateSubtopics } from "../lib/generate";
import { changeRoadmap, getRoadmap } from "../lib/db";

export async function expandTopicAction(
  roadmapId: string,
  mainPointId: string
): Promise<RoadmapMainPoint> {
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  const roadmap = await getRoadmap(roadmapId, identity.username, scope);
  if (!roadmap) throw new Error("Roadmap not found.");

  const point = roadmap.main_topics.find((topic) => topic.id === mainPointId);
  if (!point) throw new Error("Main point not found.");

  const payload = safeParse(
    ExpandTopicRequestSchema,
    {
      persona: roadmap.persona,
      subject: roadmap.subject,
      target_level: roadmap.target_level,
      full_topic_list: roadmap.main_topics.map((topic) => topic.title),
      current_module: point.title,
      mode: roadmap.mode,
    },
    "Invalid expansion request"
  );

  const result = await generateSubtopics(payload);

  // The model call ran without the lock. Re-read the stored roadmap under the lock and replace only
  // this point's subpoints and milestone. The point's own id, title and done state come from the stored copy,
  // so checkboxes saved while the model ran are kept.
  const saved = await changeRoadmap(roadmap.id, identity.username, scope, (current) => {
    const currentPoint = current.main_topics.find((topic) => topic.id === mainPointId);
    if (!currentPoint) throw new Error("Main point not found.");

    const updatedPoint: RoadmapMainPoint = {
      ...currentPoint,
      milestone: result.milestone || currentPoint.milestone,
      subtopics: result.subtopics.map((title) => ({
        id: crypto.randomUUID(),
        title,
        done: false,
        subtopics: [],
      })),
    };
    const next = {
      ...current,
      main_topics: current.main_topics.map((topic) => (topic.id === mainPointId ? updatedPoint : topic)),
      updatedAt: new Date().toISOString(),
    };
    return { next, result: updatedPoint };
  });
  if (!saved) throw new Error("Failed to save the roadmap.");

  return saved.result;
}
