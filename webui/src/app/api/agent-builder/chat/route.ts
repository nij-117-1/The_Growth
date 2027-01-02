// src/app/api/agent-builder/chat/route.ts
/**
 * POST streams a chat reply from a saved agent (AI SDK UI message stream).
 * Saved agents run in Mastra; A2A agents forward the message to the remote agent.
 * The thread must already exist for this agent and user (see chat-actions).
 */
import { handleChatStream } from "@mastra/ai-sdk";
import { createUIMessageStreamResponse } from "ai";
import { NextResponse } from "next/server";
import { getA2AAgent } from "@/features/agent-builder/lib/a2a-agent-store";
import { a2aReplyStream } from "@/features/agent-builder/lib/a2a-chat";
import { readPlace } from "@/features/agent-builder/lib/chat-place";
import { placeSystem } from "@/features/agent-builder/lib/chat-place-server";
import { runOptions } from "@/features/agent-builder/lib/run-options";
import {
  DEFAULT_THREAD_TITLE,
  deriveThreadTitle,
  findOwnedThread,
} from "@/features/agent-builder/lib/chat-threads";
import { userApprovalGate } from "@/features/agent-builder/lib/approval-policy";
import { memoryResourceId } from "@/features/agent-builder/lib/agent-store";
import { getAgentRuntime, getThreadMemory } from "@/features/agent-builder/lib/mastra-runtime";
import { enabledPrebuiltIds } from "@/features/agent-builder/lib/prebuilt-store";
import { resolveAgent } from "@/features/agent-builder/lib/resolve-agent";
import { isThreadInSkill } from "@/features/agent-builder/lib/skill-scope";
import { agentsInSkill } from "@/features/agent-builder/lib/skill-scope-store";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { currentUsername } from "@/features/agent-builder/lib/session";

interface MessagePart {
  type: string;
  text?: string;
}

export async function POST(req: Request) {
  const username = await currentUsername();
  if (!username) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { agentId, threadId, messages } = await req.json();
  const config = await resolveAgent(agentId, username);
  const remote = config ? undefined : await getA2AAgent(agentId);
  if (!config && !remote) return NextResponse.json({ error: "Agent not found" }, { status: 404 });

  if (config?.owner && !config.personal && !(await enabledPrebuiltIds(username)).has(config.id)) {
    return NextResponse.json({ error: "This agent is turned off. Turn it on to continue." }, { status: 403 });
  }

  if (!(await agentsInSkill(username))(agentId)) {
    return NextResponse.json({ error: "This agent is turned off for this skill." }, { status: 403 });
  }

  const thread = await findOwnedThread(agentId, threadId, username);
  if (!thread) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  // The agent reads and writes the active skill's memory, so another skill's chat must not use it.
  if (!readPlace(thread.metadata) && !isThreadInSkill(agentId, thread.metadata?.masterSubjectId, await getMasterSubjectScope(username))) {
    return NextResponse.json({ error: "This conversation belongs to another skill. Switch to that skill to continue." }, { status: 409 });
  }

  if (thread.title === DEFAULT_THREAD_TITLE) {
    const parts: MessagePart[] = messages.at(-1)?.parts ?? [];
    const text = parts.filter((part) => part.type === "text").map((part) => part.text ?? "").join(" ");
    if (text.trim()) {
      await getThreadMemory().updateThread({ id: threadId, title: deriveThreadTitle(text) });
    }
  }

  if (!config && remote) {
    const last = messages.at(-1);
    const text = ((last?.parts ?? []) as MessagePart[])
      .filter((part) => part.type === "text")
      .map((part) => part.text ?? "")
      .join(" ");
    const stream = a2aReplyStream({
      agent: remote,
      threadId,
      resourceId: memoryResourceId(agentId, username),
      userMessageId: last?.id ?? threadId,
      text,
    });
    return createUIMessageStreamResponse({ stream });
  }

  if (!config) return NextResponse.json({ error: "Agent not found" }, { status: 404 });

  let mastra;
  try {
    mastra = await getAgentRuntime(config, username);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load agent tools";
    return NextResponse.json({ error: message }, { status: 502 });
  }

  const run = await runOptions(config, username, thread);
  const about = await placeSystem(username, thread.metadata);
  const extras = about ? { ...run, system: [run.system, about].filter(Boolean).join("\n\n") } : run;

  const stream = await handleChatStream({
    mastra,
    agentId: config.id,
    version: "v7",
    params: {
      messages,
      ...extras,
      memory: { thread: threadId, resource: memoryResourceId(config.id, username) },
      requireToolApproval: userApprovalGate(config),
      tracingOptions: {
        metadata: { agentId: config.id, agentName: config.name, threadId, userId: username },
        tags: [config.name],
      },
    },
  });

  return createUIMessageStreamResponse({ stream });
}
