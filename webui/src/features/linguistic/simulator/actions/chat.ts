// src/features/linguistic/simulator/actions/chat.ts
/**
 * Server Action for one turn of the situational chat (replaces POST /linguistic/simulator/chat).
 * The caller holds the conversation and sends the full history each turn. The reply comes with
 * the persona's thought and the updated history.
 */
"use server";

import { generateSimulator } from "../lib/generate";
import { parseOrThrow, priorTurns, transcriptText } from "../lib/input";
import { CHAT_TURN_INSTRUCTIONS, chatTurnSchema } from "../lib/signatures";
import {
  SimulatorChatRequestSchema,
  type ChatMessage,
  type SimulatorChatRequest,
  type SimulatorChatResponse,
} from "../types";

export async function simulatorChatAction(
  input: Omit<SimulatorChatRequest, "chat_history"> & { chat_history: ChatMessage[] },
): Promise<SimulatorChatResponse> {
  const request = parseOrThrow(
    SimulatorChatRequestSchema,
    {
      persona: input.persona,
      scenario: input.scenario,
      chat_history: input.chat_history,
      user_input: input.user_input,
    },
    "Invalid simulation chat payload",
  );

  const history = priorTurns(request.chat_history, request.user_input);
  const turn = await generateSimulator({
    instructions: CHAT_TURN_INSTRUCTIONS,
    sections: [
      { label: "Persona", value: request.persona },
      { label: "Scenario", value: request.scenario },
      { label: "Chat history", value: transcriptText(history) },
      { label: "User input", value: request.user_input },
    ],
    schema: chatTurnSchema,
    toolName: "write_character_turn",
    toolDescription: "Return the character's internal thought and the dialogue for this turn.",
  });

  return {
    thought: turn.thought,
    dialogue: turn.dialogue,
    updated_history: [
      ...request.chat_history,
      { role: "User", content: request.user_input },
      { role: "Assistant", content: turn.dialogue },
    ],
  };
}
