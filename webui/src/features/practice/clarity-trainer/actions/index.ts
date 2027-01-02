// src/features/practice/clarity-trainer/actions/index.ts
/**
 * Server Actions for the Clarity Trainer: generate a scenario, evaluate a response, and (on request)
 * write a tightened version of a response or a gold-standard example. The model runs here only
 * (see lib/generate.ts). Input is validated with the zod schemas first.
 */
"use server";

import type { z } from "zod";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { logDone, shortHash } from "../../communication/log";
import {
  evaluateCommunicationResponse,
  generateCommunicationScenario,
  generateGoldStandard,
  rewriteCommunicationResponse,
} from "../lib/generate";
import {
  EvaluateRequestSchema,
  EvaluateResponseSchema,
  GoldStandardRequestSchema,
  GoldStandardResponseSchema,
  RANDOM_CHOICE,
  RewriteRequestSchema,
  RewriteResponseSchema,
  ScenarioFormSchema,
  ScenarioRequestSchema,
  ScenarioResponseSchema,
  scenarioStakes,
  scenarioTones,
  type EvaluateRequest,
  type EvaluateResponse,
  type GoldStandardRequest,
  type GoldStandardResponse,
  type RewriteRequest,
  type RewriteResponse,
  type ScenarioDifficulty,
  type ScenarioFormValues,
  type ScenarioRequest,
  type ScenarioResponse,
} from "../types";

function parse<T>(schema: z.ZodType<T>, value: unknown, label: string): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    throw new UserFacingError(`${label}: ${parsed.error.issues.map((issue) => issue.message).join(", ")}`);
  }
  return parsed.data;
}

/** Empty, "random" and missing values all mean "let the model choose". */
function choice(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed === "" || trimmed === RANDOM_CHOICE ? undefined : trimmed;
}

export async function generateScenarioAction(input: ScenarioFormValues): Promise<ActionResult<ScenarioResponse>> {
  return safeAction(async () => {
    const form = parse(ScenarioFormSchema, input, "Invalid scenario request");

    const difficulty = choice(form.difficulty);
    const tone = choice(form.tone);
    const stakes = choice(form.stakes);
    const timeLimit = choice(form.time_limit);

    const payload: ScenarioRequest = {
      difficulty: difficulty as ScenarioDifficulty | undefined,
      category: choice(form.category),
      audience: choice(form.audience),
      channel: choice(form.channel),
      tone: tone as (typeof scenarioTones)[number] | undefined,
      stakes: stakes as (typeof scenarioStakes)[number] | undefined,
      time_limit_seconds: timeLimit ? Number(timeLimit) : undefined,
      user_context: form.user_context.trim() || undefined,
      real_situation: form.real_situation.trim() || undefined,
    };
    const request = parse(ScenarioRequestSchema, payload, "Invalid scenario payload");

    const data = await generateCommunicationScenario(request);
    return parse(ScenarioResponseSchema, data, "Invalid scenario response");
  });
}

export async function evaluateResponseAction(input: EvaluateRequest): Promise<ActionResult<EvaluateResponse>> {
  const { username } = await validateIdentity();
  return safeAction(async () => {
    const request = parse(EvaluateRequestSchema, input, "Invalid evaluation request");
    const data = await evaluateCommunicationResponse(request);
    const result = parse(EvaluateResponseSchema, data, "Invalid clarity evaluation");
    await logDone(username, `practice:clarity:${shortHash(JSON.stringify(request))}`, { source: "practice", area: "people", proof: "measured", label: "Clarity practice" });
    return result;
  });
}

export async function goldStandardAction(input: GoldStandardRequest): Promise<ActionResult<GoldStandardResponse>> {
  return safeAction(async () => {
    const request = parse(GoldStandardRequestSchema, input, "Invalid gold standard request");
    const data = await generateGoldStandard(request);
    return parse(GoldStandardResponseSchema, data, "Invalid gold standard");
  });
}

export async function rewriteResponseAction(input: RewriteRequest): Promise<ActionResult<RewriteResponse>> {
  return safeAction(async () => {
    const request = parse(RewriteRequestSchema, input, "Invalid rewrite request");
    const data = await rewriteCommunicationResponse(request);
    return parse(RewriteResponseSchema, data, "Invalid rewrite");
  });
}
