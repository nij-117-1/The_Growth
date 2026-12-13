// src/features/learning/challenges/actions.ts
/**
 * Server Actions for the Challenge Giver. The model is called with the signed-in
 * user's own AI settings. The form and kept challenges are saved per user.
 */
"use server";

import { ax } from "@ax-llm/ax";
import { AiNotConfiguredError, getCurrentIdentity, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { toChallengeResult } from "./lib/normalise";
import { challengeGiverSignature } from "./lib/signatures";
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
    const { llm } = await getLlmForCurrentUser();
    const raw = await ax(challengeGiverSignature).forward(llm, input, {
      modelConfig: { temperature: TEMPERATURE },
    });
    return { ok: true, data: toChallengeResult(raw) };
  } catch (error) {
    return failure(error);
  }
}
