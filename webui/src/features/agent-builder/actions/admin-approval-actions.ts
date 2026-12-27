// src/features/agent-builder/actions/admin-approval-actions.ts
"use server";

/**
 * Server actions for the Admin Approvals page. Lists tool calls paused for an
 * admin and resumes the agent run with the decision. Admins only.
 */
import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { runOptions } from "../lib/run-options";
import { findOwnedThread } from "../lib/chat-threads";
import { getAgent, listAgents } from "../lib/agent-store";
import { isAdminApprovalPayload, userApprovalGate } from "../lib/approval-policy";
import { getRuntimeAgent } from "../lib/mastra-runtime";
import type { ActionResult } from "./agent-actions";

export interface AdminApprovalRequest {
  agentId: string;
  agentName: string;
  runId: string;
  toolCallId: string;
  toolName: string;
  args: unknown;
  threadId?: string;
  resourceId?: string;
  suspendedAt: string;
}

async function requireAdmin() {
  const identity = await validateIdentity();
  if (!identity.groups?.includes("admin")) {
    throw new Error("Only administrators can review approvals.");
  }
}

export async function listAdminApprovals(): Promise<AdminApprovalRequest[]> {
  await requireAdmin();

  const agents = await listAgents();
  const perAgent = await Promise.all(
    agents.map(async (config): Promise<AdminApprovalRequest[]> => {
      try {
        const agent = await getRuntimeAgent(config);
        const { runs } = await agent.listSuspendedRuns();
        return runs.flatMap((run) =>
          run.toolCalls.flatMap((call) =>
            !call.requiresApproval && call.toolCallId && call.toolName && isAdminApprovalPayload(call.suspendPayload)
              ? [
                  {
                    agentId: config.id,
                    agentName: config.name,
                    runId: run.runId,
                    toolCallId: call.toolCallId,
                    toolName: call.toolName,
                    args: call.suspendPayload.args,
                    threadId: run.threadId,
                    resourceId: run.resourceId,
                    suspendedAt: new Date(run.suspendedAt).toISOString(),
                  },
                ]
              : [],
          ),
        );
      } catch (error) {
        console.error(`Could not read paused runs for agent ${config.name}`, error);
        return [];
      }
    }),
  );

  return perAgent.flat().sort((a, b) => b.suspendedAt.localeCompare(a.suspendedAt));
}

export async function decideAdminApproval(input: {
  agentId: string;
  runId: string;
  toolCallId: string;
  approved: boolean;
  reason?: string;
}): Promise<ActionResult> {
  await requireAdmin();

  const config = await getAgent(input.agentId);
  if (!config) return { ok: false, error: "This agent no longer exists." };

  try {
    // The run continues for the person who started it, not for the admin.
    const { runs } = await (await getRuntimeAgent(config)).listSuspendedRuns();
    const paused = runs.find((run) => run.runId === input.runId);
    const owner = paused?.resourceId?.slice(config.id.length + 1);
    // The resumed run keeps the canvas and cards it had.
    const thread = owner && paused?.threadId ? await findOwnedThread(config.id, paused.threadId, owner) : null;
    const extras = owner && thread ? await runOptions(config, owner, thread) : {};
    // The run keeps the memory of the conversation's skill, whichever one its owner has open now.
    const tagged = thread?.metadata?.masterSubjectId;
    const skill = typeof tagged === "string" ? tagged : owner ? ((await getMasterSubjectScope(owner)).legacyId ?? undefined) : undefined;
    const agent = await getRuntimeAgent(config, owner, skill);
    const reason = input.reason?.trim();
    const stream = await agent.resumeStream(
      { approved: input.approved, ...(reason ? { reason } : {}) },
      {
        ...extras,
        runId: input.runId,
        toolCallId: input.toolCallId,
        requireToolApproval: userApprovalGate(config),
      },
    );
    // The agent keeps running after the decision. Waiting for the stream to end
    // stores the reply in the thread, so the user sees it when they reopen the chat.
    await stream.consumeStream();
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not record the decision." };
  }

  revalidatePath("/agent-builder/admin-approvals");
  revalidatePath("/chat/agents");
  return { ok: true };
}
