// src/features/tools/agent/lib/openai-messages.ts
/** Converts agent messages and MCP tools into OpenAI chat messages and tool definitions. Pure. */
import type OpenAI from "openai";
import type { AgentMessage, ToolCall, ToolSpec } from "../types";

type ChatMessage = OpenAI.Chat.ChatCompletionMessageParam;
type ChatTool = OpenAI.Chat.ChatCompletionTool;

/** System prompt first (when set), then the history in order. Tool calls and results stay paired. */
export function toOpenAIMessages(messages: AgentMessage[], systemPrompt: string): ChatMessage[] {
  const out: ChatMessage[] = [];
  const system = systemPrompt.trim();
  if (system) out.push({ role: "system", content: system });
  for (const message of messages) {
    if (message.role === "tool") {
      out.push({ role: "tool", tool_call_id: message.toolCallId ?? "", content: message.content });
    } else if (message.role === "assistant" && message.toolCalls?.length) {
      out.push({
        role: "assistant",
        content: message.content || null,
        tool_calls: message.toolCalls.map((call) => ({
          id: call.id,
          type: "function" as const,
          function: { name: call.name, arguments: JSON.stringify(call.args) },
        })),
      });
    } else if (message.role === "user") {
      out.push({ role: "user", content: message.content });
    } else {
      out.push({ role: "assistant", content: message.content });
    }
  }
  return out;
}

/** MCP tool specs as OpenAI function tools. The model sees the same names the policy uses. */
export function toOpenAITools(tools: ToolSpec[]): ChatTool[] {
  return tools.map((tool) => ({
    type: "function" as const,
    function: {
      name: tool.name,
      description: tool.description || tool.name,
      parameters: tool.inputSchema,
    },
  }));
}

/** Reads tool arguments that arrive as a JSON string (or an object). Anything else becomes {}. */
export function parseCallArgs(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) return raw as Record<string, unknown>;
  if (typeof raw !== "string" || !raw.trim()) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** Turns one tool call from the model response into the agent's ToolCall. Bad JSON gives empty args. */
export function toolCallFrom(raw: { id: string; name: string; args: unknown }): ToolCall {
  return { id: raw.id, name: raw.name, args: parseCallArgs(raw.args) };
}
