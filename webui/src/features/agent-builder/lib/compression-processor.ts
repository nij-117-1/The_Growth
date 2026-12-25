// src/features/agent-builder/lib/compression-processor.ts
/**
 * Mastra input processor that applies a thread's compression: remembered messages
 * covered by the summary are taken out of the request, and the summary goes in as
 * a system message. It runs after the memory processors and changes nothing stored.
 */
import { parseMemoryRequestContext } from "@mastra/core/memory";
import type { InputProcessor } from "@mastra/core/processors";
import type { Memory } from "@mastra/memory";
import type { ChatSettingField } from "../prebuilt/types";
import { trimOldCanvasText } from "./canvas-text";
import { readSettings, settingsSystemMessage } from "./chat-extras";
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

/** Keeps old copies of the canvas out of the request. Stored messages are not changed. */
export const canvasTrimProcessor: InputProcessor = {
  id: "canvas-trim",
  processLLMRequest: ({ prompt }) => ({ prompt: trimOldCanvasText(prompt) }),
};

/** Adds the conversation's per-chat settings (topic, background and so on) as a system message. */
export function chatSettingsProcessor(getMemory: () => Memory, fields: ChatSettingField[]): InputProcessor {
  return {
    id: "chat-settings",
    async processInput({ messageList, requestContext }) {
      const threadId = parseMemoryRequestContext(requestContext)?.thread?.id;
      if (!threadId) return messageList;
      const thread = await getMemory().getThreadById({ threadId });
      const message = settingsSystemMessage(fields, readSettings(thread?.metadata));
      if (message) messageList.addSystem(message, "chat-settings");
      return messageList;
    },
  };
}
