// src/features/agent-builder/lib/a2a-chat.ts
/**
 * Chat turns with a remote A2A agent. The thread id is the A2A contextId, so the
 * remote agent keeps one conversation per thread. If the remote task is waiting
 * for input (for example approve or reject), its taskId is kept in the thread
 * metadata and the next message answers that task. Both sides of each turn are
 * saved to the thread, so the history reloads like any other chat.
 */

import { randomUUID } from "node:crypto";
import { createUIMessageStream } from "ai";
import type { A2AAgentConfig } from "./a2a-agent-store";
import { sendA2AMessage } from "./a2a-client";
import { getThreadMemory } from "./mastra-runtime";

const OPEN_TASK_KEY = "a2aTaskId";

type MemoryMessage = Parameters<ReturnType<typeof getThreadMemory>["saveMessages"]>[0]["messages"][number];

function textMessage(
  id: string,
  role: "user" | "assistant",
  text: string,
  threadId: string,
  resourceId: string,
): MemoryMessage {
  return {
    id,
    role,
    createdAt: new Date(),
    threadId,
    resourceId,
    type: "text",
    content: { format: 2, parts: [{ type: "text", text }] },
  } as MemoryMessage;
}

async function clearOpenTask(threadId: string, resourceId: string) {
  const memory = getThreadMemory();
  const thread = await memory.getThreadById({ threadId, resourceId });
  const metadata = (thread?.metadata ?? {}) as Record<string, unknown>;
  if (!thread || !metadata[OPEN_TASK_KEY]) return;
  await memory.updateThread({
    id: threadId,
    title: thread.title,
    metadata: { ...metadata, [OPEN_TASK_KEY]: null },
  });
}

/** Streams the remote agent's reply for one user message, in the AI SDK UI message format. */
export function a2aReplyStream({
  agent,
  threadId,
  resourceId,
  userMessageId,
  text,
}: {
  agent: A2AAgentConfig;
  threadId: string;
  resourceId: string;
  userMessageId: string;
  text: string;
}) {
  return createUIMessageStream({
    execute: async ({ writer }) => {
      const memory = getThreadMemory();
      const partId = randomUUID();
      writer.write({ type: "start" });
      writer.write({ type: "text-start", id: partId });

      try {
        await memory.saveMessages({
          messages: [textMessage(userMessageId, "user", text, threadId, resourceId)],
        });

        const thread = await memory.getThreadById({ threadId, resourceId });
        const metadata = (thread?.metadata ?? {}) as Record<string, unknown>;
        const openTaskId = typeof metadata[OPEN_TASK_KEY] === "string" ? (metadata[OPEN_TASK_KEY] as string) : null;

        const reply = await sendA2AMessage({
          endpointUrl: agent.endpointUrl,
          contextId: threadId,
          openTaskId,
          text,
        });

        const answer = reply.text || `The agent finished with state ${reply.state || "unknown"}.`;
        writer.write({ type: "text-delta", id: partId, delta: answer });
        writer.write({ type: "text-end", id: partId });
        writer.write({ type: "finish", finishReason: "stop" });

        await memory.saveMessages({
          messages: [textMessage(randomUUID(), "assistant", answer, threadId, resourceId)],
        });

        if (thread && reply.openTaskId !== openTaskId) {
          await memory.updateThread({
            id: threadId,
            title: thread.title,
            metadata: { ...metadata, [OPEN_TASK_KEY]: reply.openTaskId },
          });
        }
      } catch (error) {
        // A failed turn drops any open task, so the next message starts clean.
        // The remote agent still matches the conversation by contextId.
        await clearOpenTask(threadId, resourceId).catch(() => undefined);
        writer.write({
          type: "error",
          errorText: error instanceof Error ? error.message : "The A2A agent could not be reached.",
        });
      }
    },
  });
}
