// src/features/learning/subtopic-lister/actions.ts
"use server";

import { z } from "zod";
import { newSeed } from "@/lib/seed";
import { AiNotConfiguredError, getCurrentIdentity, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/learning/lib/structured";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { listRoadmaps } from "@/features/learning/roadmap/lib/db";
import type { ActionResult, LearnedTopic, SubtopicFormValues, SubtopicResult } from "./types";
import { formatLearned, summarizeLearned } from "./lib/learned";
import { toSubtopicResult } from "./lib/normalise";
import { subtopicListerInstructions, subtopicListerSchema } from "./lib/schema";
import { INSTRUCTIONS_MAX, TOPIC_MAX } from "./options";

const TEMPERATURE = 0.7;
const NO_TOPIC = "Not chosen";
const NO_INSTRUCTIONS = "None";
const NOTHING_LEARNED = "Nothing yet";

const inputSchema = z.object({
  topic: z.string().max(TOPIC_MAX),
  level: z.enum(["beginner", "intermediate", "advanced"]),
  instructions: z.string().max(INSTRUCTIONS_MAX),
  shown: z.array(z.string().max(300)).max(60),
});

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
export async function suggestSubtopicsAction(
  values: SubtopicFormValues,
  shown: string[] = [],
): Promise<ActionResult<SubtopicResult>> {
  try {
    const parsed = inputSchema.safeParse({ ...values, shown });
    if (!parsed.success) return { ok: false, error: "Check the form and try again." };
    const input = parsed.data;
    const learned = await listLearnedAction();
    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      instructions: subtopicListerInstructions,
      sections: [
        { label: "Variation seed (use it to vary ideas, examples and wording on every run)", value: newSeed("subtopics") },
        { label: "Subject", value: input.topic.trim() || NO_TOPIC },
        { label: "Level", value: input.level },
        { label: "Completed so far", value: formatLearned(learned) || NOTHING_LEARNED },
        { label: "Already suggested", value: input.shown.join("\n") || NO_INSTRUCTIONS },
        { label: "Instructions", value: input.instructions.trim() || NO_INSTRUCTIONS },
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
