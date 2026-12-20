// src/features/practice/debate/actions/index.ts
/**
 * Server Actions for the Debate Engine: create a persona, run one turn, judge a finished debate.
 * The model runs here only (see lib/generate.ts and lib/turn.ts). Input is validated with zod first.
 */
"use server";

import type { z } from "zod";
import { generatePersona, judgeTranscripts } from "../lib/generate";
import { runDebateTurn } from "../lib/turn";
import { improveDebateTopic, suggestDebateTopics } from "../lib/topics";
import { coachDebateStatement } from "../lib/coach";
import { getDebateRecord } from "../lib/record";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import {
  CoachRequestSchema,
  CoachResponseSchema,
  DebateRecordSchema,
  DebateTurnRequestSchema,
  DebateTurnResponseSchema,
  JudgeRequestSchema,
  JudgeResponseSchema,
  PersonaFormSchema,
  PersonaResponseSchema,
  ImproveTopicRequestSchema,
  ImproveTopicResponseSchema,
  TopicSuggestionsRequestSchema,
  TopicSuggestionsResponseSchema,
  type CoachRequest,
  type CoachResponse,
  type DebateRecord,
  type DebateTurnRequest,
  type DebateTurnResponse,
  type ImproveTopicRequest,
  type ImproveTopicResponse,
  type JudgeRequest,
  type JudgeResponse,
  type PersonaFormValues,
  type PersonaResponse,
  type TopicSuggestionsRequest,
  type TopicSuggestionsResponse,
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

export async function suggestDebateTopicsAction(input: TopicSuggestionsRequest): Promise<TopicSuggestionsResponse> {
  const request = parse(TopicSuggestionsRequestSchema, input, "Invalid topic suggestion request");
  const data = await suggestDebateTopics(request);
  return parse(TopicSuggestionsResponseSchema, data, "Invalid topic suggestion response");
}

export async function improveDebateTopicAction(input: ImproveTopicRequest): Promise<ImproveTopicResponse> {
  const request = parse(ImproveTopicRequestSchema, input, "Invalid topic improve request");
  const data = await improveDebateTopic(request);
  return parse(ImproveTopicResponseSchema, data, "Invalid topic improve response");
}

export async function coachDebateStatementAction(input: CoachRequest): Promise<CoachResponse> {
  const request = parse(CoachRequestSchema, input, "Invalid coach request");
  const data = await coachDebateStatement(request);
  return parse(CoachResponseSchema, data, "Invalid coach response");
}

/** The signed-in user's judged debates. The owner comes from the server session, not the client. */
export async function getDebateRecordAction(): Promise<DebateRecord> {
  const identity = await validateIdentity();
  const data = await getDebateRecord(identity.username);
  return parse(DebateRecordSchema, data, "Invalid debate record");
}
