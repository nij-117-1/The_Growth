// src/features/practice/negotiation/lib/opponent.ts
/**
 * Server-only counterparty reply for one negotiation turn. The turn is multi-turn, so it calls the
 * OpenAI client directly with the transcript as chat messages (no structured runner). The reply and the
 * hidden internal state come back in one forced tool call. The state is normalised the same way the
 * Python service did, so a partial answer still produces a usable turn.
 */
import { UserFacingError } from "@/lib/action-result";
import "server-only";
import type OpenAI from "openai";
import { z } from "zod";
import { opponentBrief } from "./brief";
import { OPPONENT_INSTRUCTIONS, OPPONENT_TOOL_DESCRIPTION } from "./prompts";
import { opponentOutput } from "./schema";
import { concessionWillingness, type ChatMessage, type ConcessionWillingness, type InternalPosition, type NegotiationScenario } from "../types";

const TOOL_NAME = "reply_as_opponent";
const TEMPERATURE = 0.4;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Keeps only text and numbers from a model reply. Objects are dropped rather than shown as "[object Object]". */
function toStringList(value: unknown): string[] {
  const items = Array.isArray(value) ? value : [value];
  return items
    .flatMap((item) => (typeof item === "string" || typeof item === "number" || typeof item === "boolean" ? [String(item)] : []))
    .filter(Boolean);
}

/** Coerces the opponent's internal state into the InternalPosition shape, with the Python defaults. */
export function normaliseInternalPosition(raw: unknown): InternalPosition {
  const data = isRecord(raw) ? raw : {};
  const parsed = Number.parseInt(String(data.satisfaction ?? 5), 10);
  const satisfaction = Number.isNaN(parsed) ? 5 : Math.min(10, Math.max(0, parsed));
  const willingness = String(data.willingness_to_concede ?? "medium").toLowerCase();
  const level: ConcessionWillingness = (concessionWillingness as readonly string[]).includes(willingness)
    ? (willingness as ConcessionWillingness)
    : "medium";
  return {
    satisfaction,
    willingness_to_concede: level,
    concessions_made: toStringList(data.concessions_made),
    key_demands: toStringList(data.key_demands),
  };
}

/** Renders the transcript as "[role]: message" lines, as the Python service did. */
export function formatTranscript(messages: ChatMessage[]): string {
  return messages.map((item) => `[${item.role}]: ${item.message}`).join("\n");
}

const toolParameters = (() => {
  const parameters = z.toJSONSchema(opponentOutput, { target: "draft-7" }) as Record<string, unknown>;
  delete parameters.$schema;
  return parameters;
})();

export interface OpponentTurnInput {
  client: OpenAI;
  modelName: string;
  scenario: NegotiationScenario;
  /** Transcript before this turn. The opponent's messages are "assistant" turns, the user's are "user". */
  history: ChatMessage[];
  userMessage: string;
}

/** Returns the opponent's reply and internal state for the user's latest message. Throws on failure. */
export async function opponentReply(input: OpponentTurnInput): Promise<{ reply: string; position: InternalPosition }> {
  const tool: OpenAI.Chat.ChatCompletionTool = {
    type: "function",
    function: { name: TOOL_NAME, description: OPPONENT_TOOL_DESCRIPTION, parameters: toolParameters },
  };

  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    {
      role: "system",
      content: `${OPPONENT_INSTRUCTIONS}\n\nScenario (JSON):\n${JSON.stringify(opponentBrief(input.scenario), null, 2)}`,
    },
    ...input.history.map((item): OpenAI.Chat.ChatCompletionMessageParam =>
      item.role === "user" ? { role: "user", content: item.message } : { role: "assistant", content: item.message },
    ),
    { role: "user", content: input.userMessage },
  ];

  const response = await input.client.chat.completions.create({
    model: input.modelName,
    messages,
    tools: [tool],
    tool_choice: { type: "function", function: { name: TOOL_NAME } },
    temperature: TEMPERATURE,
  });

  const call = response.choices[0]?.message?.tool_calls?.find(
    (item) => item.type === "function" && item.function.name === TOOL_NAME,
  );
  if (!call || call.type !== "function") throw new UserFacingError("The opponent did not reply. Try again.");

  let args: unknown;
  try {
    args = JSON.parse(call.function.arguments);
  } catch {
    throw new UserFacingError("The opponent's reply was not valid. Try again.");
  }

  const data = isRecord(args) ? args : {};
  const reply = typeof data.response === "string" ? data.response.trim() : "";
  if (!reply) throw new UserFacingError("The opponent did not reply. Try again.");
  return { reply, position: normaliseInternalPosition(data.internal_position) };
}
