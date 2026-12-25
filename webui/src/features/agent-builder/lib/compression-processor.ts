// src/features/agent-builder/lib/compression-processor.ts
/**
 * Mastra input processor that applies a thread's compression: remembered messages
 * covered by the summary are taken out of the request, and the summary goes in as
 * a system message. It runs after the memory processors and changes nothing stored.
 */
import { parseMemoryRequestContext } from "@mastra/core/memory";
import type { InputProcessor } from "@mastra/core/processors";
import type { Memory } from "@mastra/memory";
import { isCovered, readCompression, summarySystemMessage } from "./compression";

export function compressionProcessor(getMemory: () => Memory): InputProcessor {
  return {
    id: "chat-compression",
    async processInput({ messageList, requestContext }) {
      const threadId = parseMemoryRequestContext(requestContext)?.thread?.id;
      if (!threadId) return messageList;
      // Read from storage: the copy in the request context may predate the compression.
      const thread = await getMemory().getThreadById({ threadId });
      const compression = readCompression(thread?.metadata);
      if (!compression) return messageList;

      const covered = messageList.get.remembered.db().filter((message) => isCovered(message, compression));
      messageList.removeByIds(covered.map((message) => message.id));
      messageList.addSystem(summarySystemMessage(compression.summary), "chat-summary");
      return messageList;
    },
  };
}
