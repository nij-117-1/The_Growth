// src/features/linguistic/lesson/components/chat/LessonTutorTranscript.tsx
/**
 * Message list for the Lesson Tutor. Learner messages are right-aligned bubbles. Tutor messages
 * render markdown, with the feedback on the learner's last line shown above the next step.
 */
"use client";

import { MarkdownContent } from "@/components/ui/markdown-content";
import { ChatBubble, ChatLog, TypingBubble } from "@/features/linguistic/components/ChatParts";
import type { LessonTutorUiMessage } from "../../types";

interface LessonTutorTranscriptProps {
  messages: LessonTutorUiMessage[];
  isPending: boolean;
}

export function LessonTutorTranscript({ messages, isPending }: LessonTutorTranscriptProps) {
  return (
    <ChatLog count={messages.length} pending={isPending}>
      {messages.map((message, index) => {
        const isUser = message.role === "user";
        return (
          <ChatBubble key={index} isUser={isUser}>
            {isUser ? (
              <p className="whitespace-pre-wrap break-words text-base md:text-sm">
                <span className="sr-only">You: </span>
                {message.content}
              </p>
            ) : (
              <div className="min-w-0 space-y-3">
                <p className="text-xs font-medium text-muted-foreground">AI tutor</p>
                {message.feedback && (
                  <div className="rounded-md border border-border bg-muted/50 px-3 py-2 text-sm">
                    <p className="mb-1 text-xs font-medium text-muted-foreground">Feedback on your answer</p>
                    <MarkdownContent content={message.feedback} enableMath className="max-w-none text-foreground" />
                  </div>
                )}
                <MarkdownContent content={message.content} enableMath className="max-w-none text-foreground" />
              </div>
            )}
          </ChatBubble>
        );
      })}
      {isPending && <TypingBubble />}
    </ChatLog>
  );
}
