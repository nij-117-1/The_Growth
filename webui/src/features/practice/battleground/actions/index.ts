// src/features/practice/battleground/actions/index.ts
/**
 * Server Actions for the Battleground Simulator:
 *  - setupBattleAction: settings, profile, opponent and scenario (one model call).
 *  - openingChallengeAction: the first challenge (one model call).
 *  - resolveRoundAction: judges the user's move and sets the next challenge (one model call).
 *  - debriefAction: the after-action review of a finished battle (one model call).
 *
 * Each action returns { ok, data } or { ok: false, error } instead of throwing. Next.js replaces a
 * thrown server error with a generic message in production, so a readable message has to be
 * returned as data. The full error is logged on the server.
 */
"use server";

import {
  generateBattleDebrief,
  generateBattleRound,
  generateBattleSetup,
  generateOpeningChallenge,
} from "../lib/generate";
import { UserFacingError } from "@/lib/action-result";
import {
  BattleDebriefRequestSchema,
  BattleOpeningRequestSchema,
  BattleRoundRequestSchema,
  BattleStartFormSchema,
  type ActionResult,
  type BattleDebriefRequest,
  type BattleOpeningRequest,
  type BattleOpeningResponse,
  type BattleRoundRequest,
  type BattleRoundResponse,
  type BattleSetupResponse,
  type BattleStartFormValues,
} from "../types";

function issuesText(issues: { message: string }[]): string {
  return issues.map((issue) => issue.message).join(". ");
}

async function attempt<T>(failure: string, run: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await run() };
  } catch (error) {
    // Messages written for the user (AI not set up, rate limit) are shown as they are.
    if (error instanceof UserFacingError) return { ok: false, error: error.message };
    console.error("[battleground] model step failed:", error);
    return { ok: false, error: failure };
  }
}

export async function setupBattleAction(
  input: BattleStartFormValues,
): Promise<ActionResult<BattleSetupResponse>> {
  const form = BattleStartFormSchema.safeParse(input);
  if (!form.success) return { ok: false, error: issuesText(form.error.issues) };
  return attempt("The battle could not be set up. Your settings are kept, so try again.", () =>
    generateBattleSetup(form.data),
  );
}

export async function openingChallengeAction(
  input: BattleOpeningRequest,
): Promise<ActionResult<BattleOpeningResponse>> {
  const request = BattleOpeningRequestSchema.safeParse(input);
  if (!request.success) return { ok: false, error: issuesText(request.error.issues) };
  return attempt("The opponent could not prepare the first challenge. Try again.", () =>
    generateOpeningChallenge(request.data),
  );
}

export async function resolveRoundAction(input: BattleRoundRequest): Promise<ActionResult<BattleRoundResponse>> {
  const request = BattleRoundRequestSchema.safeParse(input);
  if (!request.success) return { ok: false, error: issuesText(request.error.issues) };
  return attempt("The opponent could not answer this move. Your move is kept, so try again.", () =>
    generateBattleRound(request.data),
  );
}

export async function debriefAction(input: BattleDebriefRequest): Promise<ActionResult<string>> {
  const request = BattleDebriefRequestSchema.safeParse(input);
  if (!request.success) return { ok: false, error: issuesText(request.error.issues) };
  return attempt("The review could not be written. Your battle is kept, so try again.", () =>
    generateBattleDebrief(request.data),
  );
}
