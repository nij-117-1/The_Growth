// src/features/linguistic/simulator/components/chat/SimulatorChatTranscript.tsx
/**
 * Message list for the Simulator Chat. Persona bubbles render markdown plus a
 * muted line revealing what the persona is thinking. Built on the shared chat
 * parts (auto-scroll, typing indicator).
 */
"use client";

import { MarkdownContent } from "@/components/ui/markdown-content";
import { ChatBubble, ChatLog, TypingBubble } from "@/features/linguistic/components/ChatParts";
import type { SimulatorUiChatMessage } from "../../types";

interface SimulatorChatTranscriptProps {
  messages: SimulatorUiChatMessage[];
  isPending: boolean;
}

export function SimulatorChatTranscript({ messages, isPending }: SimulatorChatTranscriptProps) {
  return (
    <ChatLog count={messages.length} pending={isPending}>
      {messages.map((message, index) => {
        const isUser = message.role === "user";
        return (
          <ChatBubble key={index} isUser={isUser}>
            {isUser ? (
              <p className="whitespace-pre-wrap break-words text-base md:text-sm">{message.content}</p>
            ) : (
              <div className="min-w-0 space-y-2">
                <MarkdownContent content={message.content} enableMath className="max-w-none text-foreground" />
                {message.thought.trim() && (
                  <p className="border-t pt-2 text-xs italic text-muted-foreground">
                    What they&apos;re thinking: {message.thought.trim()}
                  </p>
                )}
              </div>
            )}
          </ChatBubble>
        );
      })}
      {isPending && <TypingBubble />}
    </ChatLog>
  );
}
