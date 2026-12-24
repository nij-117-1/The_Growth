// src/features/linguistic/roleplay/lib/scenario-generate.ts
/**
 * Server-only AI scenario generator for Roleplay Chat. One forced tool call through runStructured,
 * so the output is validated with zod before it reaches the form.
 */
import "server-only";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import {
  ROLEPLAY_SCENARIO_INSTRUCTIONS,
  ROLEPLAY_SCENARIO_TOOL_DESCRIPTION,
  ROLEPLAY_SCENARIO_TOOL_NAME,
  roleplayScenarioSchema,
} from "./signatures";
import type { RoleplayScenarioResponse } from "../types";

const TEMPERATURE = 1.0;

export async function generateRoleplayScenario(input: {
  hint: string;
  language: string;
}): Promise<RoleplayScenarioResponse> {
  const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
  const result = await runStructured({
    client,
    modelName,
    instructions: ROLEPLAY_SCENARIO_INSTRUCTIONS,
    sections: [
      { label: "Target language", value: input.language },
      { label: "Learner's scenario hint", value: input.hint || "None. Invent a fresh everyday situation." },
    ],
    schema: roleplayScenarioSchema,
    toolName: ROLEPLAY_SCENARIO_TOOL_NAME,
    toolDescription: ROLEPLAY_SCENARIO_TOOL_DESCRIPTION,
    temperature: TEMPERATURE,
  });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
