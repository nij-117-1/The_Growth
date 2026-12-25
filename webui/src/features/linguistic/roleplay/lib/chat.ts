// src/features/linguistic/roleplay/lib/chat.ts
/**
 * Server-only roleplay chat turn. One structured call returns the character's in-character reply
 * and the coach feedback on the learner's latest message. The persona, language, and per-turn
 * constraints go in the labelled sections; the history is included as a transcript.
 */
import "server-only";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import type { ChatMessage, RoleplayCoachFeedback } from "../types";
import {
  ROLEPLAY_TURN_INSTRUCTIONS,
  ROLEPLAY_TURN_ORDER,
  ROLEPLAY_TURN_TOOL_DESCRIPTION,
  ROLEPLAY_TURN_TOOL_NAME,
  roleplayTurnSchema,
} from "./signatures";
import { transcriptText } from "./input";

const TEMPERATURE = 0.9;

export interface RoleplayTurn {
  systemPrompt: string;
  history: ChatMessage[];
  message: string;
  language: string;
  nativeLanguage: string;
  level: string;
  seed: string;
  additionalInstructions?: string;
}

export interface RoleplayTurnResult {
  reply: string;
  replyReading: string;
  replyTranslation: string;
  /** Empty when the learner's line had no clear mistake. */
  correctedMessage: string;
  correctionNote: string;
  feedback: RoleplayCoachFeedback;
}

/** Returns the character's reply and the coach feedback. Throws a readable error on failure. */
export async function roleplayReply(turn: RoleplayTurn): Promise<RoleplayTurnResult> {
  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: ROLEPLAY_TURN_INSTRUCTIONS,
    sections: [
      { label: "Persona system prompt", value: turn.systemPrompt },
      { label: "Target language", value: turn.language },
      { label: "Learner's native language", value: turn.nativeLanguage },
      { label: "CEFR level", value: turn.level },
      { label: "Session seed", value: turn.seed },
      { label: "Additional instructions for this turn", value: turn.additionalInstructions || "Be creative." },
      { label: "Chat history", value: transcriptText(turn.history) },
      { label: "Learner's latest message", value: turn.message },
    ],
    schema: roleplayTurnSchema,
    orderRule: ROLEPLAY_TURN_ORDER,
    toolName: ROLEPLAY_TURN_TOOL_NAME,
    toolDescription: ROLEPLAY_TURN_TOOL_DESCRIPTION,
    temperature: TEMPERATURE,
  });
  if (!result.ok) throw new Error(result.error);
  const data = result.data;
  return {
    reply: data.ai_character_response,
    replyReading: data.response_reading.trim(),
    replyTranslation: data.response_translation.trim(),
    correctedMessage: data.corrected_message,
    correctionNote: data.correction_note,
    feedback: {
      linguistic_critique: data.linguistic_critique,
      fluency_score: data.fluency_score,
      suggested_strategies: data.suggested_strategies,
      is_goal_achieved: data.is_goal_achieved,
    },
  };
}
