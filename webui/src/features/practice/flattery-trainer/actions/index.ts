// src/features/practice/flattery-trainer/actions/index.ts
/**
 * Server Actions for the Flattery Trainer. Each is one structured model call on the signed-in
 * user's model. The learner's master subject is left out: it would steer the moment off-topic.
 */
"use server";

import type { z } from "zod";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured, type StructuredInput } from "@/features/ai/lib/structured";
import type { ModelTier } from "@/features/ai/types";
import { logDone, shortHash } from "../../communication/log";
import { REPLY_INSTRUCTIONS, REPORT_INSTRUCTIONS, SCENARIO_INSTRUCTIONS } from "../lib/prompts";
import {
  REPORT_ORDER,
  replyRequestSchema,
  replySchema,
  reportRequestSchema,
  reportSchema,
  scenarioSchema,
  setupSchema,
  type Message,
  type Reply,
  type ReplyRequest,
  type Report,
  type ReportRequest,
  type Scenario,
  type Setup,
} from "../lib/schemas";

function parse<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (!result.success) throw new UserFacingError(result.error.issues[0]?.message ?? "Invalid request.");
  return result.data;
}

async function ask<S extends z.ZodType>(
  request: Omit<StructuredInput<S>, "client" | "modelName" | "masterSubject">,
  tier: ModelTier,
): Promise<z.output<S>> {
  const { client, modelName } = await getLlmForCurrentUser({ tier });
  const result = await runStructured({ ...request, client, modelName, masterSubject: null });
  if (!result.ok) throw new UserFacingError(result.error);
  return result.data;
}

function momentSections(scenario: Scenario) {
  return [
    { label: "Situation", value: scenario.situation },
    { label: "The other person", value: `${scenario.person_name}, ${scenario.person_role}` },
    { label: "Things worth noticing", value: scenario.details.map((item) => `- ${item}`).join("\n") },
    { label: "Their temperament", value: scenario.temperament },
  ];
}

function transcript(scenario: Scenario, history: Message[]): string {
  return [
    `${scenario.person_name}: ${scenario.opening_line}`,
    ...history.map((message) => `${message.role === "you" ? "You" : scenario.person_name}: ${message.text}`),
  ].join("\n");
}

export async function startScenarioAction(input: Setup): Promise<ActionResult<Scenario>> {
  await validateIdentity();
  return safeAction(async () => {
    const setup = parse(setupSchema, input);
    return ask(
      {
        instructions: SCENARIO_INSTRUCTIONS,
        sections: [
          { label: "Variation ID", value: `${globalThis.crypto.randomUUID()} (pick a fresh moment, not the most obvious one)` },
          { label: "Relationship", value: setup.person },
          { label: "Difficulty", value: setup.difficulty },
          { label: "User's real situation", value: setup.real_situation || "Not given: invent one" },
        ],
        schema: scenarioSchema,
        toolName: "return_compliment_moment",
        toolDescription: "Return the practice moment and the other person.",
        temperature: 0.9,
      },
      "light",
    );
  });
}

export async function replyAction(input: ReplyRequest): Promise<ActionResult<Reply>> {
  await validateIdentity();
  return safeAction(async () => {
    const { scenario, history, message } = parse(replyRequestSchema, input);
    return ask(
      {
        instructions: REPLY_INSTRUCTIONS,
        sections: [
          ...momentSections(scenario),
          { label: "Conversation so far", value: transcript(scenario, history) },
          { label: "User's new line", value: message },
        ],
        schema: replySchema,
        toolName: "return_reply",
        toolDescription: "Return your private thought, how the line landed, then your spoken reply.",
        temperature: 0.7,
      },
      "light",
    );
  });
}

export async function reportAction(input: ReportRequest): Promise<ActionResult<Report>> {
  const { username } = await validateIdentity();
  return safeAction(async () => {
    const { scenario, history } = parse(reportRequestSchema, input);
    const conversation = transcript(scenario, history);
    const report = await ask(
      {
        instructions: REPORT_INSTRUCTIONS,
        sections: [...momentSections(scenario), { label: "Conversation", value: conversation }],
        schema: reportSchema,
        orderRule: REPORT_ORDER,
        toolName: "return_compliment_coaching",
        toolDescription: "Return what worked and what did not first, then the scores.",
        temperature: 0.3,
      },
      "complex",
    );
    await logDone(username, `practice:flattery:${shortHash(conversation)}`, {
      source: "practice",
      area: "people",
      proof: "measured",
      label: "Compliment practice",
    });
    return report;
  });
}
