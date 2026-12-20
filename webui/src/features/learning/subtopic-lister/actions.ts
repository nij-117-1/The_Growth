// src/features/learning/subtopic-lister/actions.ts
"use server";

import { newSeed } from "@/lib/seed";
import { AiNotConfiguredError, getCurrentIdentity, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { listRoadmaps } from "@/features/learning/roadmap/lib/db";
import type { ActionResult, LearnedTopic, SubtopicFormValues, SubtopicResult } from "./types";
import { formatLearned, summarizeLearned } from "./lib/learned";
import { toSubtopicResult } from "./lib/normalise";
import { subtopicListerInstructions, subtopicListerSchema } from "./lib/schema";

const TEMPERATURE = 0.7;
const NO_TOPIC = "Not chosen";
const NO_INSTRUCTIONS = "None";
const NOTHING_LEARNED = "Nothing yet";

function failure(error: unknown): { ok: false; error: string } {
  if (error instanceof AiNotConfiguredError) return { ok: false, error: error.message };
  return { ok: false, error: error instanceof Error ? error.message : "Request failed." };
}

/** What the signed-in user has finished in their roadmaps under the active master subject. */
export async function listLearnedAction(): Promise<LearnedTopic[]> {
  const identity = await getCurrentIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  return summarizeLearned(await listRoadmaps(identity.username, scope));
}

/** Suggests the next subtopics from what the signed-in user has finished in their roadmaps. */
export async function suggestSubtopicsAction(values: SubtopicFormValues): Promise<ActionResult<SubtopicResult>> {
  try {
    const learned = await listLearnedAction();
    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: subtopicListerInstructions,
      sections: [
        { label: "Variation seed (use it to vary ideas, examples and wording on every run)", value: newSeed("subtopics") },
        { label: "Subject", value: values.topic.trim() || NO_TOPIC },
        { label: "Level", value: values.level },
        { label: "Completed so far", value: formatLearned(learned) || NOTHING_LEARNED },
        { label: "Instructions", value: values.instructions.trim() || NO_INSTRUCTIONS },
      ],
      schema: subtopicListerSchema,
      toolName: "suggest_subtopics",
      toolDescription: "Return the suggested subtopics, ordered from foundational to advanced.",
      temperature: TEMPERATURE,
    });
    if (!result.ok) return { ok: false, error: result.error };
    return { ok: true, data: toSubtopicResult(result.data) };
  } catch (error) {
    return failure(error);
  }
}
