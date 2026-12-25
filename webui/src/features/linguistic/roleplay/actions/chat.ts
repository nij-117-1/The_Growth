// src/features/linguistic/roleplay/actions/chat.ts
/**
 * Server Action for one turn of the Roleplay chat. Returns the character's reply plus the coach
 * feedback on the learner's latest message. The caller holds the conversation history.
 */
"use server";

import { toResult } from "../lib/action-result";
import { roleplayReply } from "../lib/chat";
import { parseOrThrow, priorTurns } from "../lib/input";
import { HISTORY_LIMIT } from "../lib/scene";
import { mistakeFrom } from "../lib/mistake";
import { recordMistake } from "@/features/linguistic/memory/store";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import {
  RoleplayChatRequestSchema,
  type ActionResult,
  type ChatMessage,
  type RoleplayChatRequest,
  type RoleplayChatResponse,
} from "../types";

export async function roleplayChatAction(
  input: Omit<RoleplayChatRequest, "history"> & { history: ChatMessage[] },
): Promise<ActionResult<RoleplayChatResponse>> {
  return toResult(async () => {
    // The languages come from the learner's saved pair, never from the browser.
    const pair = await getChosenLanguagePairForCurrentUser();
    const request = parseOrThrow(
      RoleplayChatRequestSchema,
      { ...input, language: pair.targetLanguage },
      "That message or persona is empty or too long. Shorten it and try again.",
    );

    const turn = await roleplayReply({
      systemPrompt: request.system_prompt,
      history: priorTurns(request.history, request.message).slice(-HISTORY_LIMIT),
      message: request.message,
      language: request.language,
      nativeLanguage: pair.nativeLanguage,
      level: request.level,
      seed: request.seed,
      additionalInstructions: request.additional_instructions,
    });

    const mistake = mistakeFrom(request.message, turn.correctedMessage, turn.correctionNote);
    if (mistake) {
      // A failed save must not lose the reply.
      await recordMistake(mistake).catch((error) => console.error("[roleplay] could not save a mistake", error));
    }

    return {
      response_message: turn.reply,
      response_reading: turn.replyReading,
      response_translation: turn.replyTranslation,
      status: "success",
      feedback: turn.feedback,
    };
  });
}
