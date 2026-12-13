// src/features/practice/clarity-trainer/actions/index.ts
/**
 * Server Actions for the Clarity Trainer: generate a scenario and evaluate the user's response.
 * The model runs here only (see lib/generate.ts). Input is validated with the zod schemas first.
 */
"use server";

import type { z } from "zod";
import { evaluateCommunicationResponse, generateCommunicationScenario } from "../lib/generate";
import {
  EvaluateRequestSchema,
  EvaluateResponseSchema,
  ScenarioFormSchema,
  ScenarioRequestSchema,
  ScenarioResponseSchema,
  type EvaluateRequest,
  type EvaluateResponse,
  type ScenarioCategory,
  type ScenarioDifficulty,
  type ScenarioFormValues,
  type ScenarioRequest,
  type ScenarioResponse,
} from "../types";

function parse<T>(schema: z.ZodType<T>, value: unknown, label: string): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    throw new Error(`${label}: ${parsed.error.issues.map((issue) => issue.message).join(", ")}`);
  }
  return parsed.data;
}

export async function generateScenarioAction(input: ScenarioFormValues): Promise<ScenarioResponse> {
  const form = parse(ScenarioFormSchema, input, "Invalid scenario request");

  const payload: ScenarioRequest = {};
  if (form.difficulty !== "random") payload.difficulty = form.difficulty as ScenarioDifficulty;
  if (form.category !== "random") payload.category = form.category as ScenarioCategory;
  if (form.user_context.trim()) payload.user_context = form.user_context.trim();
  const request = parse(ScenarioRequestSchema, payload, "Invalid scenario payload");

  const data = await generateCommunicationScenario(request);
  return parse(ScenarioResponseSchema, data, "Invalid scenario response");
}

export async function evaluateResponseAction(input: EvaluateRequest): Promise<EvaluateResponse> {
  const request = parse(EvaluateRequestSchema, input, "Invalid evaluation request");
  const data = await evaluateCommunicationResponse(request);
  return parse(EvaluateResponseSchema, data, "Invalid clarity evaluation");
}
