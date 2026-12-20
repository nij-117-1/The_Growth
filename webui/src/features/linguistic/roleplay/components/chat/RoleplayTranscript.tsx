// src/features/linguistic/roleplay/components/chat/RoleplayTranscript.tsx
/**
 * Message list for the Roleplay Chat. User messages are right-aligned bubbles;
 * persona messages render markdown in a left bubble. Built on the shared chat
 * parts (auto-scroll, typing indicator).
 */
"use client";

import { MarkdownContent } from "@/components/ui/markdown-content";
import { ChatBubble, ChatLog, TypingBubble } from "@/features/linguistic/components/ChatParts";
import { CoachFeedback } from "@/features/linguistic/components/CoachFeedback";
import type { RoleplayUiMessage } from "../../types";

interface RoleplayTranscriptProps {
  messages: RoleplayUiMessage[];
  isPending: boolean;
}

export function RoleplayTranscript({ messages, isPending }: RoleplayTranscriptProps) {
  return (
    <ChatLog count={messages.length} pending={isPending}>
      {messages.map((message, index) => {
        const isUser = message.role === "user";
        return (
          <ChatBubble key={index} isUser={isUser}>
            {isUser ? (
              <p className="whitespace-pre-wrap break-words text-base md:text-sm">{message.content}</p>
            ) : (
              <div className="min-w-0 space-y-3">
                <p className="text-xs font-medium text-muted-foreground">Character (AI-generated)</p>
                <MarkdownContent content={message.content} enableMath className="max-w-none text-foreground" />
                {message.feedback && <CoachFeedback feedback={message.feedback} />}
              </div>
            )}
          </ChatBubble>
        );
      })}
      {isPending && <TypingBubble />}
    </ChatLog>
  );
}
