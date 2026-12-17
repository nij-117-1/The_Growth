// src/features/practice/debate/lib/turn.ts
/**
 * Server-only debate turn. This is multi-turn: the browser keeps the exchange history and sends it
 * with each request, and the model is called directly so the history goes in as chat messages.
 * The answer is still one forced tool call, checked with zod, with one retry (as runStructured does).
 * Replaces the Python DebateService.execute_turn.
 */
import "server-only";
import type OpenAI from "openai";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { OUTPUT_RULES, buildUserText } from "@/features/ai/lib/structured";
import { currentMasterSubject, masterSubjectPromptBlock } from "@/features/master-subject/lib/context";
import type { DebateTurnRequest, DebateTurnResponse } from "../types";
import { TURN_INSTRUCTIONS } from "./instructions";
import { turnOutput } from "./schemas";

const TEMPERATURE = 0.6;
const TOOL_NAME = "return_debate_turn";
const MAX_ATTEMPTS = 2;

/** Maps the stored history to chat messages. The webui stores every statement as role "user". */
function historyMessages(history: DebateTurnRequest["history"]): OpenAI.Chat.ChatCompletionMessageParam[] {
  return history.map((entry): OpenAI.Chat.ChatCompletionMessageParam =>
    entry.role === "assistant"
      ? { role: "assistant", content: entry.content }
      : { role: "user", content: entry.content },
  );
}

/** Generates one debate turn for the persona in the request. */
export async function runDebateTurn(input: DebateTurnRequest): Promise<DebateTurnResponse> {
  const { client, modelName } = await getLlmForCurrentUser();
  const background = masterSubjectPromptBlock(await currentMasterSubject());

  const parameters = z.toJSONSchema(turnOutput, { target: "draft-7" }) as Record<string, unknown>;
  delete parameters.$schema;
  const tool: OpenAI.Chat.ChatCompletionTool = {
    type: "function",
    function: {
      name: TOOL_NAME,
      description: "Return the opponent analysis, core claim, reasoning, spoken argument, devices and closing question.",
      parameters,
    },
  };

  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    {
      role: "system",
      content: `${TURN_INSTRUCTIONS}\n\nPersona definition:\n${input.system_prompt.trim()}\n\n${OUTPUT_RULES}${background}`,
    },
    ...historyMessages(input.history),
    {
      role: "user",
      content: buildUserText([
        { label: "Debate topic", value: input.topic },
        { label: "Debate context", value: input.context ?? "General debate" },
        { label: "Turn strategy", value: input.strategy },
        { label: "External evidence", value: input.evidence },
        { label: "Custom instructions", value: input.instructions },
      ]),
    },
  ];

  let lastError = "The model did not return a result.";

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const response = await client.chat.completions.create({
      model: modelName,
      messages,
      tools: [tool],
      tool_choice: { type: "function", function: { name: TOOL_NAME } },
      temperature: TEMPERATURE,
    });

    const message = response.choices[0]?.message;
    const call = message?.tool_calls?.find(
      (item) => item.type === "function" && item.function.name === TOOL_NAME,
    );
    if (!message || !call || call.type !== "function") {
      lastError = "The model did not call the required tool.";
      messages.push({ role: "user", content: `Call the tool "${TOOL_NAME}" with your answer.` });
      continue;
    }

    let problem: string;
    try {
      const check = turnOutput.safeParse(JSON.parse(call.function.arguments));
      if (check.success) return { ...check.data, status: "success" };
      problem = check.error.issues.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`).join("; ");
    } catch {
      problem = "The tool arguments were not valid JSON.";
    }

    lastError = problem;
    // The assistant turn and its tool result must be paired, or OpenAI-compatible APIs reject the retry.
    messages.push(message);
    messages.push({
      role: "tool",
      tool_call_id: call.id,
      content: `Validation failed: ${problem} Call "${TOOL_NAME}" again.`,
    });
  }

  throw new Error(lastError);
}
