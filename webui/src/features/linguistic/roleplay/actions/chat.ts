// src/features/linguistic/roleplay/actions/chat.ts
/**
 * Server Action for one turn of the Roleplay chat (replaces POST /linguistic/roleplay_module/chat).
 * The caller holds the conversation history and sends it each turn.
 */
"use server";

import { roleplayReply } from "../lib/chat";
import { parseOrThrow, priorTurns } from "../lib/input";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import {
  RoleplayChatRequestSchema,
  type ChatMessage,
  type RoleplayChatRequest,
  type RoleplayChatResponse,
} from "../types";

export async function roleplayChatAction(
  input: Omit<RoleplayChatRequest, "history"> & { history: ChatMessage[] },
): Promise<RoleplayChatResponse> {
  // The reply language is the learner's saved target language, never a browser value.
  const pair = await getChosenLanguagePairForCurrentUser();
  const request = parseOrThrow(
    RoleplayChatRequestSchema,
    {
      system_prompt: input.system_prompt,
      history: input.history,
      message: input.message,
      language: pair.targetLanguage,
      seed: input.seed,
      additional_instructions: input.additional_instructions,
    },
    "Invalid roleplay chat payload",
  );

  const reply = await roleplayReply({
    systemPrompt: request.system_prompt,
    history: priorTurns(request.history, request.message),
    message: request.message,
    language: request.language,
    seed: request.seed,
    additionalInstructions: request.additional_instructions,
  });

  return { response_message: reply, status: "success" };
}
