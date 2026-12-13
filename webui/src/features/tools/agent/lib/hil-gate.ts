// src/features/tools/agent/lib/hil-gate.ts
/** Resolves how a tool call is gated. Pure, so the policy can be tested without the network. */
import type { ToolMode } from "../types";

export function resolveToolMode(toolName: string, policy: Record<string, ToolMode>, fallback: ToolMode): ToolMode {
  return Object.prototype.hasOwnProperty.call(policy, toolName) ? policy[toolName] : fallback;
}
