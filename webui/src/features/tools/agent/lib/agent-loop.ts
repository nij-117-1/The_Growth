// src/features/tools/agent/lib/agent-loop.ts
/**
 * One user turn as a resumable loop. The message history is the state: a tool call with no
 * matching tool message is "open". When an open call needs approval, the loop stops and returns
 * it. A later request answers it with applyDecision(), then advance() continues the turn.
 * Dependencies are injected, so this file has no network or storage access.
 */
import type {
  AgentMessage,
  ApprovalDecision,
  AuditDecision,
  AuditEntry,
  CompletionResult,
  PendingApproval,
  ToolCall,
  ToolMode,
  ToolOutput,
  ToolSpec,
} from "../types";
import { PREVIEW_LENGTH } from "./audit-model";
import { resolveToolMode } from "./hil-gate";
import { makeMessage, toolMessage } from "./thread-model";

export interface LoopDeps {
  complete: (messages: AgentMessage[], tools: ToolSpec[]) => Promise<CompletionResult>;
  tools: ToolSpec[];
  callTool: (name: string, args: Record<string, unknown>) => Promise<ToolOutput>;
  policy: Record<string, ToolMode>;
  defaultMode: ToolMode;
  audit: (entry: AuditEntry) => Promise<void>;
  newId: () => string;
  maxSteps: number;
}

export type LoopResult = { status: "done" } | { status: "awaiting-approval"; approval: PendingApproval };

/** Tool calls from the last assistant turn that have no tool result yet. Pure. */
export function openCalls(messages: AgentMessage[]): ToolCall[] {
  let index = messages.length - 1;
  while (index >= 0 && !(messages[index].role === "assistant" && messages[index].toolCalls?.length)) index -= 1;
  if (index < 0) return [];
  const answered = new Set(messages.slice(index + 1).flatMap((m) => (m.role === "tool" && m.toolCallId ? [m.toolCallId] : [])));
  return (messages[index].toolCalls ?? []).filter((call) => !answered.has(call.id));
}

export function gateFor(call: ToolCall, deps: Pick<LoopDeps, "tools" | "policy" | "defaultMode">): ToolMode {
  const known = deps.tools.some((tool) => tool.name === call.name);
  return known ? resolveToolMode(call.name, deps.policy, deps.defaultMode) : "deny";
}

/** Runs the model and tool calls until the turn is done or a call needs the user's decision. */
export async function advance(history: AgentMessage[], deps: LoopDeps): Promise<{ messages: AgentMessage[]; result: LoopResult }> {
  const messages = [...history];
  let modelCalls = 0;

  for (;;) {
    const open = openCalls(messages);
    if (open.length > 0) {
      for (const call of open) {
        const mode = gateFor(call, deps);
        if (mode === "ask" || mode === "ask-edit") {
          return { messages, result: { status: "awaiting-approval", approval: { callId: call.id, name: call.name, args: call.args, mode } } };
        }
        messages.push(await executeCall(call, mode === "deny" ? "policy-denied" : "auto", call.args, deps));
      }
      continue;
    }

    if (modelCalls >= deps.maxSteps) {
      messages.push(makeMessage("assistant", `Stopped after ${deps.maxSteps} steps without a final answer.`));
      return { messages, result: { status: "done" } };
    }

    modelCalls += 1;
    const step = await deps.complete(messages, deps.tools);
    if (step.toolCalls.length === 0) {
      messages.push(makeMessage("assistant", step.content));
      return { messages, result: { status: "done" } };
    }
    messages.push(makeMessage("assistant", step.content, { toolCalls: step.toolCalls }));
  }
}

/** Applies the user's answer to one waiting call. Then advance() should run. */
export async function applyDecision(
  history: AgentMessage[],
  callId: string,
  decision: ApprovalDecision,
  deps: LoopDeps,
): Promise<AgentMessage[]> {
  const call = openCalls(history).find((item) => item.id === callId);
  if (!call) throw new Error("That tool call is no longer waiting for approval.");
  const mode = gateFor(call, deps);
  if (mode !== "ask" && mode !== "ask-edit") throw new Error("That tool call does not need approval.");

  const messages = [...history];
  if (decision.type === "deny") {
    messages.push(await executeCall(call, "denied", call.args, deps));
    return messages;
  }
  const args = mode === "ask-edit" && decision.args ? decision.args : call.args;
  const kind: AuditDecision = JSON.stringify(args) === JSON.stringify(call.args) ? "approved" : "edited";
  messages.push(await executeCall(call, kind, args, deps));
  return messages;
}

async function executeCall(
  call: ToolCall,
  decision: AuditDecision,
  args: Record<string, unknown>,
  deps: LoopDeps,
): Promise<AgentMessage> {
  if (decision === "policy-denied" || decision === "denied") {
    const text = decision === "policy-denied" ? `Tool "${call.name}" is blocked by policy.` : `The user denied the call to "${call.name}".`;
    await deps.audit(auditEntry(call, args, decision, "not-run", text, deps));
    return toolMessage(call, text, true);
  }
  try {
    const output = await deps.callTool(call.name, args);
    await deps.audit(auditEntry(call, args, decision, output.isError ? "error" : "ok", output.text, deps));
    return toolMessage(call, output.text, output.isError);
  } catch (error) {
    const text = error instanceof Error ? error.message : "The tool call failed.";
    await deps.audit(auditEntry(call, args, decision, "error", text, deps));
    return toolMessage(call, text, true);
  }
}

function auditEntry(
  call: ToolCall,
  args: Record<string, unknown>,
  decision: AuditDecision,
  outcome: AuditEntry["outcome"],
  result: string,
  deps: Pick<LoopDeps, "newId">,
): AuditEntry {
  return {
    id: deps.newId(),
    at: Date.now(),
    tool: call.name,
    args,
    decision,
    outcome,
    resultPreview: result.slice(0, PREVIEW_LENGTH),
  };
}
