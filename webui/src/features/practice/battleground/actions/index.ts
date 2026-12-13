// src/features/practice/battleground/actions/index.ts
/**
 * Server Actions for the Battleground Simulator: start (init), next challenge, and evaluate.
 * The model runs here only (see lib/generate.ts). Input is validated with the zod schemas first.
 */
"use server";

import type { z } from "zod";
import { generateBattleChallenge, generateBattleEvaluation, generateBattleStart } from "../lib/generate";
import {
  BattleChallengeRequestSchema,
  BattleEvaluateRequestSchema,
  BattleStartFormSchema,
  type BattleChallengeRequest,
  type BattleChallengeResponse,
  type BattleEvaluateRequest,
  type BattleEvaluateResponse,
  type BattleStartFormValues,
  type BattleStartResponse,
} from "../types";

function parse<T>(schema: z.ZodType<T>, value: unknown, label: string): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    throw new Error(`${label}: ${parsed.error.issues.map((issue) => issue.message).join(", ")}`);
  }
  return parsed.data;
}

export async function initBattleAction(input: BattleStartFormValues): Promise<BattleStartResponse> {
  const form = parse(BattleStartFormSchema, input, "Invalid battleground init request");
  return generateBattleStart(form);
}

export async function challengeBattleAction(input: BattleChallengeRequest): Promise<BattleChallengeResponse> {
  const request = parse(BattleChallengeRequestSchema, input, "Invalid battleground challenge request");
  return generateBattleChallenge(request);
}

export async function evaluateBattleAction(input: BattleEvaluateRequest): Promise<BattleEvaluateResponse> {
  const request = parse(BattleEvaluateRequestSchema, input, "Invalid battleground evaluate request");
  return generateBattleEvaluation(request);
}
