// src/features/agent-builder/lib/approval-policy.ts
/**
 * Human-in-the-loop rules for MCP tools. A tool can need approval from the user
 * in the chat, from an admin on the Admin Approvals page, or both (user first).
 * The agent pauses while it waits, and resumes after the decision.
 */

import { z } from "zod";
import type { AgentConfig, ApprovalLevel } from "./agent-store";

export const ADMIN_APPROVAL_KIND = "admin-approval";

/** Payload stored with an admin suspension, shown to the admin on review. */
export const adminApprovalPayload = z.object({
  kind: z.literal(ADMIN_APPROVAL_KIND),
  toolName: z.string(),
  args: z.unknown(),
});
export type AdminApprovalPayload = z.infer<typeof adminApprovalPayload>;

/** What an admin sends when deciding a suspended tool call. */
export const adminApprovalDecision = z.object({
  approved: z.boolean(),
  reason: z.string().optional(),
});
export type AdminApprovalDecision = z.infer<typeof adminApprovalDecision>;

export function levelForTool(config: AgentConfig, toolKey: string): ApprovalLevel | undefined {
  for (const server of config.mcpServers) {
    const level = server.approvals[toolKey];
    if (level) return level;
  }
  return undefined;
}

export function needsUserApproval(level: ApprovalLevel | undefined): boolean {
  return level === "user" || level === "both";
}

export function needsAdminApproval(level: ApprovalLevel | undefined): boolean {
  return level === "admin" || level === "both";
}

/** Per-call check that pauses the run until the user approves in the chat. */
export function userApprovalGate(config: AgentConfig) {
  return ({ toolName }: { toolName: string }) => needsUserApproval(levelForTool(config, toolName));
}

export function isAdminApprovalPayload(value: unknown): value is AdminApprovalPayload {
  return adminApprovalPayload.safeParse(value).success;
}
