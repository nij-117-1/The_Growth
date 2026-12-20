// src/features/practice/battleground/actions/index.ts
/**
 * Server Actions for the Battleground Simulator:
 *  - setupBattleAction: settings, profile, opponent and scenario (one model call).
 *  - openingChallengeAction: the first challenge (one model call).
 *  - resolveRoundAction: judges the user's move and sets the next challenge (one model call).
 * The model runs here only (see lib/generate.ts). Input is validated with the zod schemas first.
 */
"use server";

import type { z } from "zod";
import { generateBattleRound, generateBattleSetup, generateOpeningChallenge } from "../lib/generate";
import {
  BattleOpeningRequestSchema,
  BattleRoundRequestSchema,
  BattleStartFormSchema,
  type BattleOpeningRequest,
  type BattleOpeningResponse,
  type BattleRoundRequest,
  type BattleRoundResponse,
  type BattleSetupResponse,
  type BattleStartFormValues,
} from "../types";

function parse<T>(schema: z.ZodType<T>, value: unknown, label: string): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    throw new Error(`${label}: ${parsed.error.issues.map((issue) => issue.message).join(", ")}`);
  }
  return parsed.data;
}

export async function setupBattleAction(input: BattleStartFormValues): Promise<BattleSetupResponse> {
  const form = parse(BattleStartFormSchema, input, "Invalid battleground setup");
  return generateBattleSetup(form);
}

export async function openingChallengeAction(input: BattleOpeningRequest): Promise<BattleOpeningResponse> {
  const request = parse(BattleOpeningRequestSchema, input, "Invalid opening challenge request");
  return generateOpeningChallenge(request);
}

export async function resolveRoundAction(input: BattleRoundRequest): Promise<BattleRoundResponse> {
  const request = parse(BattleRoundRequestSchema, input, "Invalid round request");
  return generateBattleRound(request);
}
