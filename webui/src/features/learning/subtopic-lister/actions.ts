// src/features/learning/subtopic-lister/actions.ts
"use server";

import { ax } from "@ax-llm/ax";
import { AiNotConfiguredError, getCurrentIdentity, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { listRoadmaps } from "@/features/learning/roadmap/lib/db";
import type { ActionResult, SubtopicFormValues, SubtopicResult } from "./types";
import { formatLearned, summarizeLearned } from "./lib/learned";
import { toSubtopicResult } from "./lib/normalise";
import { subtopicListerSignature } from "./lib/signature";

const TEMPERATURE = 0.7;
const NO_TOPIC = "Not chosen";
const NO_INSTRUCTIONS = "None";
const NOTHING_LEARNED = "Nothing yet";

function failure(error: unknown): { ok: false; error: string } {
  if (error instanceof AiNotConfiguredError) return { ok: false, error: error.message };
  return { ok: false, error: error instanceof Error ? error.message : "Request failed." };
}

/** Suggests the next subtopics from what the signed-in user has finished in their roadmaps. */
export async function suggestSubtopicsAction(values: SubtopicFormValues): Promise<ActionResult<SubtopicResult>> {
  try {
    const identity = await getCurrentIdentity();
    const learned = summarizeLearned(await listRoadmaps(identity.username));
    const { llm } = await getLlmForCurrentUser();
    const result = await ax(subtopicListerSignature).forward(
      llm,
      {
        topic: values.topic.trim() || NO_TOPIC,
        level: values.level,
        learnedTopics: formatLearned(learned) || NOTHING_LEARNED,
        userInstructions: values.instructions.trim() || NO_INSTRUCTIONS,
      },
      { modelConfig: { temperature: TEMPERATURE } },
    );
    return { ok: true, data: toSubtopicResult(result) };
  } catch (error) {
    return failure(error);
  }
}
