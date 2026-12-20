// src/features/linguistic/language-tester/actions/roleplay.ts
/**
 * Server Action for a turn of the Language Tester roleplay (replaces
 * POST /linguistic/language_tester/roleplay/continue). Gives grammatical feedback on the
 * latest user message and the character's next line. The caller holds the conversation history.
 */
"use server";

import { generateTester } from "../lib/generate";
import { parseOrThrow, priorTurns, transcriptText } from "../lib/input";
import { ROLEPLAY_TURN_INSTRUCTIONS, ROLEPLAY_TURN_ORDER, roleplayTurnSchema } from "../lib/signatures";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import {
  RoleplayAssessRequestSchema,
  type ChatMessage,
  type RoleplayAssessRequest,
  type RoleplayAssessResponse,
} from "../types";

export async function roleplayAssessAction(
  input: Omit<RoleplayAssessRequest, "chat_history" | "seed"> & {
    chat_history: ChatMessage[];
    seed: string;
  },
): Promise<RoleplayAssessResponse> {
  // The target language comes from the learner's saved pair, never from the browser.
  const pair = await getChosenLanguagePairForCurrentUser();
  const request = parseOrThrow(
    RoleplayAssessRequestSchema,
    {
      target_language: pair.targetLanguage,
      level: input.level,
      scenario: input.scenario,
      user_persona: input.user_persona,
      chat_history: input.chat_history,
      user_latest_response: input.user_latest_response,
      seed: input.seed,
    },
    "Invalid roleplay request payload",
  );

  const history = priorTurns(request.chat_history, request.user_latest_response);

  return generateTester({
    instructions: ROLEPLAY_TURN_INSTRUCTIONS,
    sections: [
      { label: "Target language", value: request.target_language },
      { label: "CEFR level", value: request.level },
      { label: "Scenario", value: request.scenario },
      { label: "User persona", value: request.user_persona },
      { label: "Chat history", value: transcriptText(history) },
      { label: "User latest response", value: request.user_latest_response },
      { label: "Seed", value: request.seed },
    ],
    schema: roleplayTurnSchema,
    orderRule: ROLEPLAY_TURN_ORDER,
    toolName: "write_roleplay_turn",
    toolDescription: "Return the critique, the character's next line, the strategies, the fluency score, and whether the goal is met.",
    temperature: 0.8,
  });
}
