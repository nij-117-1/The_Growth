// src/features/linguistic/roleplay/actions/scenario.ts
/**
 * Server Action that asks the AI for a roleplay scenario (title and persona prompt). The target
 * language comes from the learner's saved pair, never from the browser.
 */
"use server";

import { toResult } from "../lib/action-result";
import { generateRoleplayScenario } from "../lib/scenario-generate";
import { parseOrThrow } from "../lib/input";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import {
  RoleplayScenarioRequestSchema,
  type ActionResult,
  type RoleplayScenarioResponse,
} from "../types";

export async function roleplayScenarioAction(input: {
  hint: string;
}): Promise<ActionResult<RoleplayScenarioResponse>> {
  return toResult(async () => {
    const pair = await getChosenLanguagePairForCurrentUser();
    const request = parseOrThrow(
      RoleplayScenarioRequestSchema,
      { hint: input.hint, language: pair.targetLanguage },
      "Invalid scenario request",
    );
    return generateRoleplayScenario(request);
  });
}
