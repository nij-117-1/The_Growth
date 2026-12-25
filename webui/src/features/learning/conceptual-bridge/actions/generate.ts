// src/features/learning/conceptual-bridge/actions/generate.ts
/**
 * Server Action for the Conceptual Bridge Builder. Builds a deep structural
 * analogy between two seemingly unrelated concepts, using the signed-in user's
 * model profile. Port of the Python ConceptualBridgeBuilder signature.
 */
"use server";

import { newSeed } from "@/lib/seed";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/learning/lib/structured";
import { type OrderRule } from "@/features/ai/lib/structured";
import {
  BridgeFormSchema,
  BridgeRequestSchema,
  type BridgeFormValues,
  type BridgeRequest,
  type BridgeResponse,
} from "../types";
import { parseOrThrow } from "../lib/parse";
import { toActionResult } from "@/features/learning/explainer/lib/run";
import type { ActionResult } from "@/features/learning/explainer/lib/result";

const TEMPERATURE = 0.8;

const instructions = `Forces connections between unrelated domains to enhance cognitive flexibility.
Targets: creativity, analogical thinking, and knowledge transfer.

Fields you receive:
- Concept A: the first concept.
- Concept B: the second, seemingly unrelated concept.
- Abstraction depth: the level to pitch the analogy at. surface means everyday resemblances,
  structural means shared mechanisms, and systemic means whole-system dynamics.
- Seed: a number that varies the creative connections. Use it to pick a different angle each time.

Fields you write, in this order:
- structural_analogy: the deep structural similarity between the two concepts, in Markdown: one
  sentence naming the shared pattern, then a list of 3 to 4 lines, each "part of A → part of B: why".
  Do not use headings.
- bridging_narrative: a story that connects concept A to concept B in 2-3 sentences.
- where_it_breaks: the most important way the analogy misleads, in 1-2 sentences.
- insight_question: a question that forces the user to find the missing link.
- cognitive_flexibility_score: an integer from 1 to 5 for the estimated transfer-learning
  potential (5 is high).`;

const bridgeSchema = z.object({
  structural_analogy: z.string(),
  bridging_narrative: z.string(),
  where_it_breaks: z.string(),
  insight_question: z.string(),
  cognitive_flexibility_score: z.number(),
});

const orderRule: OrderRule = {
  reasoning: ["structural_analogy", "bridging_narrative", "where_it_breaks", "insight_question"],
  numeric: ["cognitive_flexibility_score"],
};

/** Truncates to an integer clamped to 1-5. Falls back to 3 for a non-number. */
function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 3;
  return Math.max(1, Math.min(5, Math.trunc(value)));
}

export async function generateBridgeAction(
  input: BridgeFormValues
): Promise<ActionResult<BridgeResponse>> {
  return toActionResult(async () => {
    // Use the parsed values (trimmed concepts, default depth), so the stored inputs match what the
    // client compares against.
    const form = parseOrThrow(BridgeFormSchema, input, "Invalid bridge request");

    const payload: BridgeRequest = {
      concept_a: form.concept_a,
      concept_b: form.concept_b,
      abstraction_depth: form.abstraction_depth,
    };
    parseOrThrow(BridgeRequestSchema, payload, "Invalid bridge payload");

    const seed = newSeed("bridge");

    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions,
      sections: [
        { label: "Concept A", value: payload.concept_a },
        { label: "Concept B", value: payload.concept_b },
        { label: "Abstraction depth", value: payload.abstraction_depth },
        { label: "Seed", value: seed },
      ],
      schema: bridgeSchema,
      toolName: "build_conceptual_bridge",
      toolDescription:
        "Return the structural analogy, the bridging narrative, where it breaks, the insight question, and the score.",
      orderRule,
      temperature: TEMPERATURE,
    });
    if (!result.ok) throw new Error(result.error);

    return {
      structural_analogy: result.data.structural_analogy,
      bridging_narrative: result.data.bridging_narrative,
      where_it_breaks: result.data.where_it_breaks,
      insight_question: result.data.insight_question,
      cognitive_flexibility_score: clampScore(result.data.cognitive_flexibility_score),
      status: "success",
      concept_a: payload.concept_a,
      concept_b: payload.concept_b,
      abstraction_depth: payload.abstraction_depth,
    };
  });
}
