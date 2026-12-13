// src/features/practice/debate/actions/index.ts
/**
 * Server Actions for the Debate Engine: create a persona, run one turn, judge a finished debate.
 * The model runs here only (see lib/generate.ts and lib/turn.ts). Input is validated with zod first.
 */
"use server";

import type { z } from "zod";
import { generatePersona, judgeTranscripts } from "../lib/generate";
import { runDebateTurn } from "../lib/turn";
import {
  DebateTurnRequestSchema,
  DebateTurnResponseSchema,
  JudgeRequestSchema,
  JudgeResponseSchema,
  PersonaFormSchema,
  PersonaResponseSchema,
  type DebateTurnRequest,
  type DebateTurnResponse,
  type JudgeRequest,
  type JudgeResponse,
  type PersonaFormValues,
  type PersonaResponse,
} from "../types";

function parse<T>(schema: z.ZodType<T>, value: unknown, label: string): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    throw new Error(`${label}: ${parsed.error.issues.map((issue) => issue.message).join(", ")}`);
  }
  return parsed.data;
}

export async function createPersonaAction(input: PersonaFormValues): Promise<PersonaResponse> {
  const form = parse(PersonaFormSchema, input, "Invalid persona request");
  const data = await generatePersona({
    ...form,
    influences: form.influences
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    custom_constraints: form.custom_constraints?.trim() || undefined,
  });
  return parse(PersonaResponseSchema, data, "Invalid persona response");
}

export async function debateTurnAction(input: DebateTurnRequest): Promise<DebateTurnResponse> {
  const request = parse(DebateTurnRequestSchema, input, "Invalid debate turn request");
  const data = await runDebateTurn(request);
  return parse(DebateTurnResponseSchema, data, "Invalid debate turn response");
}

export async function judgeDebateAction(input: JudgeRequest): Promise<JudgeResponse> {
  const request = parse(JudgeRequestSchema, input, "Invalid debate judge request");
  const data = await judgeTranscripts(request);
  return parse(JudgeResponseSchema, data, "Invalid debate judge response");
}
