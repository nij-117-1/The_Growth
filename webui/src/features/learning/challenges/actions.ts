// src/features/learning/challenges/actions.ts
/**
 * Server Actions for the Challenge Giver. The model is called with the signed-in
 * user's own AI settings. The form and kept challenges are saved per user.
 */
"use server";

import { newSeed } from "@/lib/seed";
import { AiNotConfiguredError, getCurrentIdentity, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { toChallengeResult } from "./lib/normalise";
import { challengeGiverInstructions, challengeGiverOrder, challengeGiverSchema } from "./lib/schema";
import { readChallengeDraft, writeChallengeDraft } from "./lib/store";
import { clampCount, DEFAULT_CHALLENGES, INSTRUCTIONS_MAX, requireText, TOPIC_MAX } from "./lib/validate";
import type { ActionResult, ChallengeDraft, ChallengeFormValues, ChallengeResult } from "./types";

const TEMPERATURE = 0.6;

const DEFAULTS: ChallengeFormValues = {
  topic: "",
  challengeType: "solve",
  skillLevel: "beginner",
  timeMinutes: 30,
  numChallenges: DEFAULT_CHALLENGES,
  instructions: "",
};

function failure(error: unknown): { ok: false; error: string } {
  if (error instanceof AiNotConfiguredError) return { ok: false, error: error.message };
  return { ok: false, error: error instanceof Error ? error.message : "Request failed." };
}

export async function loadChallengeDraft(): Promise<ActionResult<ChallengeDraft>> {
  try {
    const identity = await getCurrentIdentity();
    return { ok: true, data: await readChallengeDraft(identity.username, DEFAULTS) };
  } catch (error) {
    return failure(error);
  }
}

export async function saveChallengeDraft(draft: ChallengeDraft): Promise<ActionResult> {
  try {
    const identity = await getCurrentIdentity();
    await writeChallengeDraft(identity.username, draft, DEFAULTS);
    return { ok: true, data: undefined };
  } catch (error) {
    return failure(error);
  }
}

export async function giveChallenges(values: ChallengeFormValues): Promise<ActionResult<ChallengeResult>> {
  try {
    const instructions = values.instructions.trim();
    const input = {
      topic: requireText(values.topic, "Topic", TOPIC_MAX),
      challengeType: values.challengeType,
      skillLevel: values.skillLevel,
      timeMinutes: values.timeMinutes,
      numChallenges: clampCount(values.numChallenges),
      customInstructions: instructions === "" ? "None" : requireText(instructions, "Instructions", INSTRUCTIONS_MAX),
    };
    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: challengeGiverInstructions,
      sections: [
        { label: "Variation seed (use it to vary ideas, examples and wording on every run)", value: newSeed("challenge") },
        { label: "Topic", value: input.topic },
        { label: "Challenge type", value: input.challengeType },
        { label: "Learner level", value: input.skillLevel },
        { label: "Time limit (minutes)", value: String(input.timeMinutes) },
        { label: "Number of challenges", value: String(input.numChallenges) },
        { label: "Custom instructions", value: input.customInstructions },
      ],
      schema: challengeGiverSchema,
      toolName: "give_challenges",
      toolDescription: "Return the challenges and the coach note for the learner.",
      orderRule: challengeGiverOrder,
      temperature: TEMPERATURE,
    });
    if (!result.ok) return { ok: false, error: result.error };
    return { ok: true, data: toChallengeResult(result.data) };
  } catch (error) {
    return failure(error);
  }
}
